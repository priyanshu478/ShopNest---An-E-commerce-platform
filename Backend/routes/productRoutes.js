const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

const os = require("os");
const multer = require("multer");
const upload = multer({ dest: os.tmpdir() });

const router = express.Router();
const {
  getCatalogProducts,
  getProducts,
  getAdminProducts,
  getAdminProductById,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controller/productController");
const {
  getProductReviews,
  getMyProductReview,
  submitProductReview,
} = require("../controller/reviewController");

//get all products
router.route("/").get(getProducts).post(protect, admin, upload.single("imageUrl"), createProduct);

//get filtered, sorted and paginated catalog products
router.get("/catalog", getCatalogProducts);
router.get("/admin", protect, admin, getAdminProducts);
router.get("/admin/:id", protect, admin, getAdminProductById);

router.get("/:id/reviews", getProductReviews);
router.get("/:id/reviews/mine", protect, getMyProductReview);
router.post("/:id/reviews", protect, submitProductReview);

//get, update, delete product by id
router.route("/:id").get(getProductById).put(protect, admin, upload.single("imageUrl"), updateProduct).delete(protect, admin, deleteProduct);

module.exports = router;