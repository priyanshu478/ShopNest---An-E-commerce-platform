import { useContext, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/toastContext";
import { clearCart } from "../redux/cartSlice";
import { formatCurrency } from "../utils/formatCurrency";
import "../styles/checkout.css";

const API_URL = "http://localhost:5000/api";
let razorpayScriptPromise;

const loadRazorpay = () => {
  if (window.Razorpay) {
    return Promise.resolve();
  }
  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      razorpayScriptPromise = null;
      reject(new Error("Secure payment could not be loaded. Please try again."));
    };
    document.body.appendChild(script);
  });
  return razorpayScriptPromise;
};

const readResponse = async (response) => {
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response. Please try again.");
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("The server returned an unexpected response. Please try again.");
  }

  if (!response.ok) {
    throw new Error(
      typeof data.message === "string"
        ? data.message
        : "Checkout could not be completed. Please try again.",
    );
  }

  return data;
};

const createQuoteSignature = (totalAmount, items) =>
  JSON.stringify({
    totalAmount: Math.round(Number(totalAmount) * 100),
    items: items
      .map((item) => ({
        productId: String(item.productId).toLowerCase(),
        qty: Number(item.qty),
        price: Math.round(Number(item.price) * 100),
      }))
      .sort((first, second) =>
        first.productId.localeCompare(second.productId),
      ),
  });

const initialAddress = {
  fullName: "",
  street: "",
  city: "",
  postalCode: "",
  country: "India",
};

const Checkout = () => {
  const { user } = useContext(AuthContext);
  const dispatch = useDispatch();
  const toast = useToast();
  const cartItems = useSelector((state) => state.cart.cartItems);
  const [address, setAddress] = useState(() => ({
    ...initialAddress,
    fullName: user?.name ?? "",
  }));
  const [formError, setFormError] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState(null);
  const [paymentSession, setPaymentSession] = useState(null);
  const [serverQuote, setServerQuote] = useState(null);
  const [acceptedQuote, setAcceptedQuote] = useState(null);
  const [completedOrder, setCompletedOrder] = useState(null);

  const subtotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.price) * (Number(item.cartQuantity) || 0),
    0,
  );
  const clientQuoteSignature = createQuoteSignature(
    subtotal,
    cartItems.map((item) => ({
      productId: item.id ?? item._id,
      qty: Number(item.cartQuantity) || 0,
      price: Number(item.price) || 0,
    })),
  );

  const handleAddressChange = (event) => {
    const { name, value } = event.target;
    setAddress((currentAddress) => ({ ...currentAddress, [name]: value }));
    setPaymentSession(null);
    setFormError("");
  };

  const confirmPayment = async (paymentResponse, checkoutToken) => {
    setIsProcessing(true);
    setPendingConfirmation({ paymentResponse, checkoutToken });

    try {
      const response = await fetch(`${API_URL}/payment/verify`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${user.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...paymentResponse,
          checkoutToken,
        }),
      });
      const data = await readResponse(response);

      if (!data.order || typeof data.order._id !== "string") {
        throw new Error("Payment was received, but the order could not be confirmed. Please retry confirmation.");
      }

      dispatch(clearCart());
      setPendingConfirmation(null);
      setCompletedOrder(data.order);
      if (data.confirmationEmailSent === false) {
        toast.warning("Your order is confirmed, but its email receipt could not be sent.");
      } else {
        toast.success("Payment confirmed. Your order is placed!");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Payment was received, but order confirmation failed. Please retry.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!user?.token) {
      setFormError("Please sign in before placing your order.");
      return;
    }

    if (cartItems.length === 0) {
      setFormError("Your cart is empty.");
      return;
    }

    const normalizedAddress = Object.fromEntries(
      Object.entries(address).map(([field, value]) => [field, value.trim()]),
    );
    if (Object.values(normalizedAddress).some((value) => !value)) {
      setFormError("Complete each delivery address field to continue.");
      return;
    }

    const items = cartItems.map((item) => ({
      productId: item.id ?? item._id,
      qty: Number(item.cartQuantity),
    }));
    if (
      items.some(
        (item) =>
          typeof item.productId !== "string" ||
          !Number.isSafeInteger(item.qty) ||
          item.qty < 1,
      )
    ) {
      setFormError("Your cart contains an item with invalid details. Please review it.");
      return;
    }

    setIsProcessing(true);
    try {
      await loadRazorpay();
      let data =
        paymentSession && acceptedQuote === paymentSession.signature
          ? paymentSession
          : null;

      if (!data) {
        const response = await fetch(`${API_URL}/payment/create`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${user.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ items, shippingAddress: normalizedAddress }),
        });
        const responseData = await readResponse(response);

        if (
          !responseData.order ||
          typeof responseData.order.id !== "string" ||
          !Number.isSafeInteger(responseData.order.amount) ||
          responseData.order.currency !== "INR" ||
          typeof responseData.keyId !== "string" ||
          typeof responseData.checkoutToken !== "string" ||
          !Number.isFinite(responseData.totalAmount) ||
          responseData.order.amount !== Math.round(responseData.totalAmount * 100) ||
          !Array.isArray(responseData.items) ||
          responseData.items.length === 0 ||
          responseData.items.some(
            (item) =>
              !item ||
              typeof item.productId !== "string" ||
              !Number.isSafeInteger(item.qty) ||
              item.qty < 1 ||
              !Number.isFinite(item.price) ||
              item.price < 0,
          )
        ) {
          throw new Error("The payment service returned incomplete checkout details.");
        }

        const quoteSignature = createQuoteSignature(
          responseData.totalAmount,
          responseData.items,
        );
        data = { ...responseData, signature: quoteSignature };
        setServerQuote({
          totalAmount: data.totalAmount,
          items: data.items,
          signature: quoteSignature,
        });
        if (
          clientQuoteSignature !== quoteSignature &&
          acceptedQuote !== quoteSignature
        ) {
          setPaymentSession(data);
          setAcceptedQuote(null);
          setIsProcessing(false);
          toast.warning(
            "Product prices have changed. Review the updated total before continuing.",
          );
          return;
        }
      }

      setPaymentSession(null);
      let paymentFlowSettled = false;
      const payment = new window.Razorpay({
        key: data.keyId,
        amount: data.order.amount,
        currency: data.order.currency,
        name: "ShopNest",
        description: "Secure checkout",
        order_id: data.order.id,
        prefill: {
          name: normalizedAddress.fullName,
          email: user.email ?? "",
        },
        theme: { color: "#c2410c" },
        handler: (paymentResponse) => {
          paymentFlowSettled = true;
          confirmPayment(paymentResponse, data.checkoutToken);
        },
        modal: {
          ondismiss: () => {
            if (!paymentFlowSettled) {
              setIsProcessing(false);
              toast.info("Payment was cancelled. Your cart is unchanged.");
            }
          },
        },
      });

      payment.on("payment.failed", (paymentError) => {
        paymentFlowSettled = true;
        setIsProcessing(false);
        toast.error(
          paymentError?.error?.description ||
            "Payment failed. Your cart is unchanged; please try again.",
        );
      });
      payment.open();
    } catch (error) {
      setIsProcessing(false);
      toast.error(
        error instanceof Error
          ? error.message
          : "Checkout could not be started. Please try again.",
      );
    }
  };

  const handleRetryConfirmation = () => {
    if (pendingConfirmation) {
      confirmPayment(
        pendingConfirmation.paymentResponse,
        pendingConfirmation.checkoutToken,
      );
    }
  };

  const handleAcceptQuote = () => {
    if (serverQuote) {
      setAcceptedQuote(serverQuote.signature);
    }
  };

  const summaryItems = serverQuote?.items ?? cartItems.map((item) => ({
    productId: item.id ?? item._id,
    name: item.name,
    imageUrl: item.imageUrl,
    qty: Number(item.cartQuantity) || 0,
    price: Number(item.price) || 0,
  }));
  const displayedTotal = serverQuote?.totalAmount ?? subtotal;
  const quoteNeedsAcceptance =
    serverQuote &&
    acceptedQuote !== serverQuote.signature &&
    serverQuote.signature !== clientQuoteSignature;

  return (
    <main className="checkout-page">
      <div className="checkout-container">
        <header className="checkout-heading">
          <div>
            <p className="checkout-eyebrow">Almost yours</p>
            <h1>Checkout</h1>
            <p className="checkout-heading-copy">
              A few details, then your ShopNest finds are on their way.
            </p>
          </div>
          <div className="checkout-step" aria-label="Step 2 of 2">
            <span>02</span>
            <span>Secure checkout</span>
          </div>
        </header>

        {completedOrder ? (
          <section className="checkout-state checkout-success" role="status">
            <span className="checkout-success-mark" aria-hidden="true">✓</span>
            <p className="checkout-eyebrow">Order confirmed</p>
            <h2>Thank you for shopping with ShopNest.</h2>
            <p>
              Your payment is confirmed. Order reference:{" "}
              <strong>{completedOrder._id}</strong>
            </p>
            <Link className="checkout-primary-link" to="/">
              Continue shopping <span aria-hidden="true">→</span>
            </Link>
          </section>
        ) : !user?.token ? (
          <section className="checkout-state">
            <h2>Sign in to continue</h2>
            <p>Your cart will be waiting when you return.</p>
            <Link
              className="checkout-primary-link"
              to="/login"
              state={{ from: "/checkout" }}
            >
              Sign in <span aria-hidden="true">→</span>
            </Link>
          </section>
        ) : cartItems.length === 0 && !pendingConfirmation ? (
          <section className="checkout-state">
            <h2>Your cart is empty</h2>
            <p>Add a few favorites before heading to checkout.</p>
            <Link className="checkout-primary-link" to="/cart">
              Back to cart <span aria-hidden="true">→</span>
            </Link>
          </section>
        ) : (
          <div className="checkout-layout">
            <form className="checkout-address" onSubmit={handleSubmit} noValidate>
              <section className="checkout-panel">
                <div className="checkout-panel-heading">
                  <span className="checkout-panel-number">01</span>
                  <div>
                    <h2>Delivery details</h2>
                    <p>Where should we send your order?</p>
                  </div>
                </div>

                <div className="checkout-fields">
                  <label className="checkout-field checkout-field-wide">
                    <span>Full name</span>
                    <input
                      autoComplete="name"
                      maxLength="120"
                      name="fullName"
                      onChange={handleAddressChange}
                      required
                      value={address.fullName}
                    />
                  </label>
                  <label className="checkout-field checkout-field-wide">
                    <span>Street address</span>
                    <input
                      autoComplete="street-address"
                      maxLength="200"
                      name="street"
                      onChange={handleAddressChange}
                      placeholder="House number and street"
                      required
                      value={address.street}
                    />
                  </label>
                  <label className="checkout-field">
                    <span>City</span>
                    <input
                      autoComplete="address-level2"
                      maxLength="100"
                      name="city"
                      onChange={handleAddressChange}
                      required
                      value={address.city}
                    />
                  </label>
                  <label className="checkout-field">
                    <span>Postal code</span>
                    <input
                      autoComplete="postal-code"
                      maxLength="20"
                      name="postalCode"
                      onChange={handleAddressChange}
                      required
                      value={address.postalCode}
                    />
                  </label>
                  <label className="checkout-field checkout-field-wide">
                    <span>Country</span>
                    <input
                      autoComplete="country-name"
                      maxLength="100"
                      name="country"
                      onChange={handleAddressChange}
                      required
                      value={address.country}
                    />
                  </label>
                </div>
              </section>

              {formError && (
                <p className="checkout-error" role="alert">
                  <span aria-hidden="true">!</span> {formError}
                </p>
              )}

              {pendingConfirmation && (
                <div className="checkout-confirmation-retry" role="alert">
                  <p>
                    Your payment details were received, but order confirmation
                    is still pending. Retry safely; duplicate orders will not be
                    created.
                  </p>
                  <button
                    disabled={isProcessing}
                    onClick={handleRetryConfirmation}
                    type="button"
                  >
                    {isProcessing ? "Confirming…" : "Retry order confirmation"}
                  </button>
                </div>
              )}

              {quoteNeedsAcceptance && (
                <div className="checkout-price-change" role="alert">
                  <p>
                    Current product prices differ from the prices saved in your
                    cart. Review the updated summary, then accept the new total.
                  </p>
                  <button onClick={handleAcceptQuote} type="button">
                    Accept updated total of {formatCurrency(serverQuote.totalAmount)}
                  </button>
                </div>
              )}

              <button
                className="checkout-submit"
                disabled={
                  isProcessing ||
                  Boolean(pendingConfirmation) ||
                  Boolean(quoteNeedsAcceptance)
                }
                type="submit"
              >
                {isProcessing
                  ? "Preparing secure payment…"
                  : `Continue to payment · ${formatCurrency(displayedTotal)}`}
                {!isProcessing && <span aria-hidden="true">→</span>}
              </button>
              <p className="checkout-secure-note">
                <span aria-hidden="true">✓</span>
                Secure payment powered by Razorpay. Prices are charged in INR.
              </p>
            </form>

            <aside className="checkout-order-panel" aria-label="Order summary">
              <div className="checkout-order-heading">
                <div>
                  <p className="checkout-eyebrow">Your picks</p>
                  <h2>Order summary</h2>
                </div>
                <span>{summaryItems.length} {summaryItems.length === 1 ? "item" : "items"}</span>
              </div>

              <div className="checkout-order-items">
                {summaryItems.map((item) => {
                  const quantity = Number(item.qty) || 0;
                  const price = Number(item.price) || 0;
                  return (
                    <article className="checkout-order-item" key={item.productId}>
                      <div className="checkout-order-image-wrap">
                        <img src={item.imageUrl} alt="" />
                        <span>{quantity}</span>
                      </div>
                      <div className="checkout-order-item-copy">
                        <h3>{item.name}</h3>
                        <p>{formatCurrency(price)} each</p>
                      </div>
                      <strong>{formatCurrency(price * quantity)}</strong>
                    </article>
                  );
                })}
              </div>

              <div className="checkout-totals">
                <p>
                  <span>Subtotal</span>
                  <strong>{formatCurrency(displayedTotal)}</strong>
                </p>
                <p>
                  <span>Shipping &amp; taxes</span>
                  <strong>Not added</strong>
                </p>
                <p className="checkout-grand-total">
                  <span>Total</span>
                  <strong>{formatCurrency(displayedTotal)}</strong>
                </p>
              </div>
              <p className="checkout-shipping-note">
                This checkout charges the product subtotal only. Shipping and
                taxes are not calculated here. Prices and stock are verified by
                the server before payment.
              </p>
              <Link className="checkout-back-link" to="/cart">
                ← Return to cart
              </Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
};

export default Checkout;