const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Razorpay = require("razorpay");
const Order = require("../model/Order");
const Product = require("../model/product");
const sendEmail = require("../utils/sendEmail");

const createOrder = async (req, res) => {
  try {
    const { items, shippingAddress } = req.body;
    const requiredAddressFields = [
      "fullName",
      "street",
      "city",
      "postalCode",
      "country",
    ];
    if (
      !shippingAddress ||
      typeof shippingAddress !== "object" ||
      requiredAddressFields.some(
        (field) =>
          typeof shippingAddress[field] !== "string" ||
          !shippingAddress[field].trim() ||
          shippingAddress[field].trim().length > 200,
      )
    ) {
      return res.status(400).json({ message: "Enter a complete delivery address." });
    }

    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
      return res.status(400).json({ message: "Your cart has no valid items." });
    }

    const quantities = new Map();
    for (const item of items) {
      const productId =
        typeof item?.productId === "string"
          ? item.productId.toLowerCase()
          : item?.productId;
      const quantity = Number(item?.qty);
      if (
        typeof productId !== "string" ||
        !/^[a-f\d]{24}$/i.test(productId) ||
        !mongoose.Types.ObjectId.isValid(productId) ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
      ) {
        return res.status(400).json({ message: "Your cart contains invalid item details." });
      }

      const totalQuantity = (quantities.get(productId) || 0) + quantity;
      if (!Number.isSafeInteger(totalQuantity)) {
        return res.status(400).json({ message: "An item quantity is too large." });
      }
      quantities.set(productId, totalQuantity);
    }

    const products = await Product.find({
      _id: { $in: Array.from(quantities.keys()) },
    });
    if (products.length !== quantities.size) {
      return res.status(404).json({ message: "One or more products are no longer available." });
    }

    const orderItems = [];
    const summaryItems = [];
    let amount = 0;
    for (const product of products) {
      const quantity = quantities.get(String(product._id));
      const stock = Number(product.stock);
      const priceInPaise = Math.round(Number(product.price) * 100);
      if (!Number.isSafeInteger(stock) || stock < quantity) {
        return res.status(409).json({
          message: `${product.name} does not have enough stock for this quantity.`,
        });
      }
      if (!Number.isSafeInteger(priceInPaise) || priceInPaise < 0) {
        throw new Error(`Product ${product._id} has an invalid price.`);
      }

      amount += priceInPaise * quantity;
      orderItems.push({
        productId: String(product._id),
        qty: quantity,
        price: priceInPaise / 100,
      });
      summaryItems.push({
        productId: String(product._id),
        name: product.name,
        imageUrl: product.imageUrl,
        qty: quantity,
        price: priceInPaise / 100,
      });
    }

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return res.status(400).json({ message: "The order total is invalid." });
    }
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new Error("Razorpay credentials are not configured.");
    }
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const normalizedAddress = Object.fromEntries(
      requiredAddressFields.map((field) => [
        field,
        shippingAddress[field].trim(),
      ]),
    );
    const checkoutId = crypto.randomBytes(16).toString("hex");
    const instance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    const order = await instance.orders.create({
      amount,
      currency: "INR",
      receipt: crypto.randomBytes(10).toString("hex"),
      notes: {
        userId: String(req.user._id),
        checkoutId,
      },
    });

    const checkoutToken = jwt.sign(
      {
        userId: String(req.user._id),
        checkoutId,
        orderId: order.id,
        amount,
        currency: "INR",
        items: orderItems,
        address: normalizedAddress,
      },
      process.env.JWT_SECRET,
      { expiresIn: "30m" },
    );

    return res.status(201).json({
      order,
      keyId: process.env.RAZORPAY_KEY_ID,
      checkoutToken,
      totalAmount: amount / 100,
      items: summaryItems,
    });
  } catch (error) {
    console.error("Could not create checkout payment order:", error);
    return res.status(500).json({ message: "Could not start secure checkout." });
  }
};

const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
      checkoutToken,
    } = req.body;
    if (
      typeof razorpayOrderId !== "string" ||
      typeof razorpayPaymentId !== "string" ||
      typeof razorpaySignature !== "string" ||
      !/^[a-f\d]{64}$/i.test(razorpaySignature) ||
      typeof checkoutToken !== "string"
    ) {
      return res.status(400).json({ message: "Payment confirmation details are incomplete." });
    }
    if (!process.env.RAZORPAY_KEY_SECRET || !process.env.JWT_SECRET) {
      throw new Error("Payment verification credentials are not configured.");
    }

    const claims = jwt.verify(checkoutToken, process.env.JWT_SECRET);
    if (
      claims.userId !== String(req.user._id) ||
      claims.orderId !== razorpayOrderId ||
      !Array.isArray(claims.items) ||
      !claims.items.length ||
      claims.currency !== "INR" ||
      !Number.isSafeInteger(claims.amount)
    ) {
      return res.status(400).json({ message: "Checkout session is invalid or has expired." });
    }

    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");
    const expectedSignature = Buffer.from(generatedSignature, "hex");
    const receivedSignature = Buffer.from(razorpaySignature, "hex");
    if (
      expectedSignature.length !== receivedSignature.length ||
      !crypto.timingSafeEqual(expectedSignature, receivedSignature)
    ) {
      return res.status(400).json({ message: "Payment verification failed." });
    }

    const existingOrder = await Order.findOne({ paymentId: razorpayPaymentId });
    if (existingOrder) {
      if (String(existingOrder.user) !== String(req.user._id)) {
        return res.status(409).json({ message: "This payment is already linked to another order." });
      }
      return res.status(200).json({
        message: "Payment was already confirmed.",
        order: existingOrder,
        confirmationEmailSent: true,
      });
    }

    const instance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    const [gatewayOrder, payment] = await Promise.all([
      instance.orders.fetch(razorpayOrderId),
      instance.payments.fetch(razorpayPaymentId),
    ]);

    if (
      gatewayOrder.id !== razorpayOrderId ||
      gatewayOrder.notes?.userId !== String(req.user._id) ||
      gatewayOrder.notes?.checkoutId !== claims.checkoutId ||
      gatewayOrder.amount !== claims.amount ||
      gatewayOrder.currency !== claims.currency ||
      gatewayOrder.status !== "paid" ||
      payment.order_id !== razorpayOrderId ||
      payment.status !== "captured" ||
      payment.amount !== claims.amount ||
      payment.currency !== claims.currency
    ) {
      return res.status(400).json({ message: "The payment is not fully captured for this order." });
    }

    const order = await Order.create({
      user: req.user._id,
      items: claims.items,
      totalAmount: claims.amount / 100,
      address: claims.address,
      paymentId: razorpayPaymentId,
    });

    let confirmationEmailSent = true;
    try {
      const address = claims.address;
      const emailProducts = await Product.find({
        _id: { $in: order.items.map((item) => item.productId) },
      })
        .select("_id name")
        .lean();
      const productNames = new Map(
        emailProducts.map((product) => [String(product._id), product.name]),
      );
      const itemLines = order.items.map((item) => {
        const quantity = Number(item.qty);
        const unitPrice = Number(item.price);
        const lineTotal = quantity * unitPrice;
        const name =
          productNames.get(String(item.productId)) || "Product unavailable";

        return `- ${name}\n  Quantity: ${quantity} | Unit price: INR ${unitPrice.toFixed(2)} | Line total: INR ${lineTotal.toFixed(2)}`;
      });
      const orderDate = new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeZone: "Asia/Kolkata",
      }).format(order.createdAt);
      const emailBody = [
        `Dear ${req.user.name || address.fullName},`,
        "",
        "Thank you for your purchase. Your payment has been received and your order is confirmed.",
        "",
        "ORDER SUMMARY",
        `Order number: ${order._id}`,
        `Order date: ${orderDate}`,
        `Status: ${order.status}`,
        `Payment reference: ${order.paymentId}`,
        "",
        "ITEMS",
        ...itemLines,
        "",
        `TOTAL PAID: INR ${order.totalAmount.toFixed(2)}`,
        "",
        "DELIVERY ADDRESS",
        address.fullName,
        address.street,
        `${address.city}, ${address.postalCode}`,
        address.country,
        "",
        "We’ll send another update when your order is on its way.",
      ].join("\n");

      await sendEmail(
        req.user.email,
        "ShopNest order confirmation",
        emailBody,
      );
    } catch (error) {
      confirmationEmailSent = false;
      console.error(`Could not send confirmation email for order ${order._id}:`, error);
    }

    return res.status(201).json({
      message: "Payment verified and order placed.",
      order,
      confirmationEmailSent,
    });
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      return res.status(400).json({ message: "Checkout session is invalid or has expired." });
    }
    if (error.code === 11000) {
      const existingOrder = await Order.findOne({
        paymentId: req.body.razorpay_payment_id,
      });
      if (existingOrder && String(existingOrder.user) === String(req.user._id)) {
        return res.status(200).json({
          message: "Payment was already confirmed.",
          order: existingOrder,
          confirmationEmailSent: true,
        });
      }
    }
    console.error("Could not verify checkout payment:", error);
    return res.status(500).json({ message: "Could not confirm payment. Please retry." });
  }
};

module.exports = { createOrder, verifyPayment };