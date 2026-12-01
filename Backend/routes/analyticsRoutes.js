const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");
const { getAdminStats } = require("../controller/analyticsController");

router.route("/").get(protect, admin, getAdminStats);

module.exports = router;