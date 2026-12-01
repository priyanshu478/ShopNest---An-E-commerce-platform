const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");
const { myOrders, getOrderById, updateOrderStatus, getOrders } = require("../controller/orderController");

router.route("/").get(protect, admin, getOrders);
router.route("/myOrders").get(protect, myOrders);
router.route("/:id/status").put(protect, admin, updateOrderStatus);
router.route("/:id").get(protect, getOrderById);

module.exports = router;