const express = require("express");
const app = express();
const cors = require("cors");
const dotenv = require("dotenv");
const userRoutes = require("./routes/authRoutes");

dotenv.config();

const connectDB = require("./config/db");
const { syncProductRatings } = require("./utils/syncProductRatings");

let initializationPromise;

const initializeApp = () => {
  if (!initializationPromise) {
    initializationPromise = connectDB()
      .then(syncProductRatings)
      .catch((error) => {
        initializationPromise = null;
        throw error;
      });
  }

  return initializationPromise;
};

app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://127.0.0.1:5000",
    "https://shopnest-ecommerce-platform-flame.vercel.app",
    process.env.FRONTEND_URL,
  ].filter(Boolean),
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(async (req, res, next) => {
  try {
    await initializeApp();
    next();
  } catch (error) {
    console.error("Failed to initialize the database:", error);
    next(error);
  }
});

app.use('/api/auth', userRoutes);
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/orders", require("./routes/ordersRoutes"));
app.use("/api/payment", require("./routes/paymentRoutes"));
app.use("/api/analytics", require("./routes/analyticsRoutes"));

app.get("/", (req, res) => {
  res.send("API is running...");
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await initializeApp();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Failed to start server:", error);
    process.exitCode = 1;
  });
}

module.exports = app;