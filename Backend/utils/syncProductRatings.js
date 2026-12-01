const mongoose = require("mongoose");
const Product = require("../model/product");
const ProductReview = require("../model/ProductReview");

const calculateProductRating = async (productId) => {
  const productObjectId =
    typeof productId === "string"
      ? new mongoose.Types.ObjectId(productId)
      : productId;
  const [summary] = await ProductReview.aggregate([
    { $match: { product: productObjectId } },
    {
      $group: {
        _id: "$product",
        averageRating: { $avg: "$rating" },
        numReviews: { $sum: 1 },
      },
    },
  ]);
  const rating = summary
    ? Math.round(summary.averageRating * 10) / 10
    : 0;
  const numReviews = summary ? summary.numReviews : 0;

  await Product.updateOne(
    { _id: productObjectId },
    { $set: { rating, numReviews } },
  );

  return { rating, numReviews };
};

const syncProductRatings = async () => {
  await ProductReview.init();
  const summaries = await ProductReview.aggregate([
    {
      $group: {
        _id: "$product",
        averageRating: { $avg: "$rating" },
        numReviews: { $sum: 1 },
      },
    },
  ]);
  const operations = [
    {
      updateMany: {
        filter: {},
        update: { $set: { rating: 0, numReviews: 0 } },
      },
    },
    ...summaries.map((summary) => ({
      updateOne: {
        filter: { _id: summary._id },
        update: {
          $set: {
            rating: Math.round(summary.averageRating * 10) / 10,
            numReviews: summary.numReviews,
          },
        },
      },
    })),
  ];

  await Product.bulkWrite(operations);
};

module.exports = { calculateProductRating, syncProductRatings };
