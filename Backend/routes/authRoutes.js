const express = require("express");
const router = express.Router();
const {
  registerUser,
  verifyEmail,
  resendVerificationOtp,
  loginUser,
  logoutUser,
  getUsers,
} = require("../controller/authController");
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

router.post("/register", registerUser);
router.post("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerificationOtp);
router.post("/login", loginUser);
router.post("/logout", logoutUser);
router.get("/users", protect, admin, getUsers);

module.exports = router;