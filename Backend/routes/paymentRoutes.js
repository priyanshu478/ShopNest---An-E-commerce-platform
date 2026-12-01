const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");
const { createOrder, verifyPayment } = require("../controller/paymentController");

router.route("/create").post(protect, createOrder);
router.route("/verify").post(protect, verifyPayment);

module.exports = router;