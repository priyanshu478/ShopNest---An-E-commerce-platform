const User = require("../model/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const sendEmail = require("../utils/sendEmail");

const OTP_LIFETIME_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }
  return process.env.JWT_SECRET;
};

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: "7d",
  });
};

const hashOtp = (otp) =>
  crypto
    .createHmac("sha256", getJwtSecret())
    .update(otp)
    .digest("hex");

const createOtp = () => crypto.randomInt(100000, 1000000).toString();

const saveAndSendOtp = async (user, subject, greeting) => {
  const otp = createOtp();
  const now = new Date();
  user.verificationOtpHash = hashOtp(otp);
  user.verificationOtpExpiresAt = new Date(now.getTime() + OTP_LIFETIME_MS);
  user.verificationOtpSentAt = now;
  user.verificationOtpAttempts = 0;
  await user.save();

  try {
    await sendEmail(
      user.email,
      subject,
      `${greeting}\n\nYour ShopNest verification code is ${otp}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
    );
  } catch (error) {
    user.verificationOtpHash = undefined;
    user.verificationOtpExpiresAt = undefined;
    user.verificationOtpSentAt = undefined;
    user.verificationOtpAttempts = 0;
    await user.save();
    throw error;
  }
};

const registerUser = async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    return res.status(400).json({
      message: "Enter a name, valid email address, and password of at least 8 characters.",
    });
  }

  let createdUser;
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists. Please sign in.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    createdUser = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "user",
    });
    await saveAndSendOtp(
      createdUser,
      "Verify your ShopNest account",
      `Hello ${createdUser.name},`,
    );

    return res.status(201).json({
      email: createdUser.email,
      message: "Account created. Enter the verification code sent to your email.",
    });
  } catch (error) {
    if (createdUser) {
      try {
        await User.findByIdAndDelete(createdUser._id);
      } catch (cleanupError) {
        console.error("Could not remove incomplete account:", cleanupError);
      }
    }
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists. Please sign in.",
      });
    }
    console.error("Registration failed:", error);
    return res.status(503).json({
      message: "We couldn’t send a verification code right now. Please try again.",
    });
  }
};

const verifyEmail = async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";
  const otp = typeof body.otp === "string" ? body.otp.trim() : "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({
      message: "Enter a valid email address and the 6-digit verification code.",
    });
  }

  try {
    const user = await User.findOne({ email }).select(
      "+verificationOtpHash +verificationOtpExpiresAt +verificationOtpAttempts",
    );
    if (!user) {
      return res.status(400).json({ message: "The verification code is invalid or expired." });
    }
    if (user.verified) {
      return res.status(200).json({ message: "Your email is already verified." });
    }
    if (user.verificationOtpAttempts >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({
        message: "Too many incorrect attempts. Request a new verification code.",
      });
    }
    if (
      !user.verificationOtpHash ||
      !user.verificationOtpExpiresAt ||
      user.verificationOtpExpiresAt.getTime() <= Date.now()
    ) {
      return res.status(400).json({
        message: "The verification code is invalid or expired. Request a new code.",
      });
    }

    const submittedHash = Buffer.from(hashOtp(otp), "hex");
    const storedHash = Buffer.from(user.verificationOtpHash, "hex");
    const matches =
      submittedHash.length === storedHash.length &&
      crypto.timingSafeEqual(submittedHash, storedHash);

    if (!matches) {
      user.verificationOtpAttempts += 1;
      await user.save();
      return res.status(
        user.verificationOtpAttempts >= OTP_MAX_ATTEMPTS ? 429 : 400,
      ).json({
        message:
          user.verificationOtpAttempts >= OTP_MAX_ATTEMPTS
            ? "Too many incorrect attempts. Request a new verification code."
            : "That verification code is incorrect. Please try again.",
      });
    }

    user.verified = true;
    user.verificationOtpHash = undefined;
    user.verificationOtpExpiresAt = undefined;
    user.verificationOtpSentAt = undefined;
    user.verificationOtpAttempts = 0;
    await user.save();

    return res.status(200).json({ message: "Your email has been verified." });
  } catch (error) {
    console.error("Email verification failed:", error);
    return res.status(500).json({ message: "We couldn’t verify your email right now." });
  }
};

const resendVerificationOtp = async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }

  const genericResponse = {
    message:
      "If an unverified ShopNest account exists and is eligible for a new code, it will be sent shortly.",
  };

  try {
    const user = await User.findOne({ email }).select(
      "+verificationOtpHash +verificationOtpExpiresAt +verificationOtpSentAt +verificationOtpAttempts",
    );
    if (!user || user.verified) {
      return res.status(200).json(genericResponse);
    }

    if (
      user.verificationOtpSentAt &&
      Date.now() - user.verificationOtpSentAt.getTime() < OTP_RESEND_COOLDOWN_MS
    ) {
      return res.status(200).json(genericResponse);
    }

    await saveAndSendOtp(
      user,
      "Your ShopNest verification code",
      `Hello ${user.name},`,
    );
    return res.status(200).json(genericResponse);
  } catch (error) {
    console.error("Resending verification code failed:", error);
    return res.status(503).json({
      message: "We couldn’t send a verification code right now. Please try again.",
    });
  }
};

const loginUser = async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";
  const password = typeof body.password === "string" ? body.password : "";
  try {
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.verified) {
      return res.status(403).json({
        code: "EMAIL_NOT_VERIFIED",
        message: "Verify your email address before signing in.",
      });
    }

    return res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      verified: user.verified,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error("Login failed:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const logoutUser = async (req, res) => {
    try {
        // Invalidate the token on the client side by removing it from local storage or cookies
        res.status(200).json({ message: "User logged out successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};

const getUsers = async (req, res) => {
    try {
        const users = await User.find({})
          .select("-password")
          .sort({ createdAt: -1 });
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};


module.exports = {
  registerUser,
  verifyEmail,
  resendVerificationOtp,
  loginUser,
  logoutUser,
  getUsers,
};