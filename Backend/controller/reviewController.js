const mongoose = require("mongoose");
const Order = require("../model/Order");
const Product = require("../model/product");
const ProductReview = require("../model/ProductReview");
const { calculateProductRating } = require("../utils/syncProductRatings");

const getValidProduct = async (productId, res) => {
  if (!mongoose.isValidObjectId(productId)) {
    res.status(400).json({ message: "Invalid product id." });
    return null;
  }

  const product = await Product.findById(productId).select("_id");
  if (!product) {
    res.status(404).json({ message: "Product not found." });
    return null;
  }

  return product;
};

const hasDeliveredPurchase = (productId, userId) =>
  Order.exists({
    user: userId,
    status: "Delivered",
    "items.productId": productId,
  });

const getProductReviews = async (req, res) => {
  try {
    const product = await getValidProduct(req.params.id, res);
    if (!product) {
      return;
    }

    const reviews = await ProductReview.find({ product: product._id })
      .sort({ updatedAt: -1, _id: -1 })
      .limit(50)
      .populate("user", "name -_id")
      .lean();

    return res.json({ reviews });
  } catch (error) {
    console.error("Could not load product reviews:", error);
    return res.status(500).json({ message: "Could not load product reviews." });
  }
};

const getMyProductReview = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Please sign in to review this product." });
    }

    const product = await getValidProduct(req.params.id, res);
    if (!product) {
      return;
    }

    const [eligible, review] = await Promise.all([
      hasDeliveredPurchase(product._id, req.user._id),
      ProductReview.findOne({ product: product._id, user: req.user._id })
        .select("rating comment createdAt updatedAt")
        .lean(),
    ]);

    return res.json({ eligible: Boolean(eligible), review });
  } catch (error) {
    console.error("Could not load review eligibility:", error);
    return res.status(500).json({ message: "Could not check review eligibility." });
  }
};

const submitProductReview = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Please sign in to review this product." });
    }

    const product = await getValidProduct(req.params.id, res);
    if (!product) {
      return;
    }

    const rating = req.body && req.body.rating;
    const comment =
      req.body && typeof req.body.comment === "string"
        ? req.body.comment.trim()
        : "";

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Choose a whole-star rating from 1 to 5." });
    }
    if (!comment || comment.length > 1000) {
      return res.status(400).json({
        message: "Write a review between 1 and 1000 characters.",
      });
    }

    const eligible = await hasDeliveredPurchase(product._id, req.user._id);
    if (!eligible) {
      return res.status(403).json({
        message: "Only customers with a delivered order can review this product.",
      });
    }

    const reviewFilter = { product: product._id, user: req.user._id };
    const update = { $set: { rating, comment } };
    const options = {
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
      upsert: true,
    };
    let review;

    try {
      review = await ProductReview.findOneAndUpdate(
        reviewFilter,
        update,
        options,
      );
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }

      review = await ProductReview.findOneAndUpdate(
        reviewFilter,
        update,
        { ...options, upsert: false },
      );
      if (!review) {
        throw error;
      }
    }

    const summary = await calculateProductRating(product._id);
    await review.populate("user", "name -_id");

    return res.json({
      review: {
        _id: review._id,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt,
        user: review.user,
      },
      ...summary,
    });
  } catch (error) {
    console.error("Could not save product review:", error);
    return res.status(500).json({ message: "Could not save your review." });
  }
};

module.exports = {
  getProductReviews,
  getMyProductReview,
  submitProductReview,
};
