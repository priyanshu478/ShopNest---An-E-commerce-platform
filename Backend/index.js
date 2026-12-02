const express = require("express");
const path = require("path")
const app = express();
const cors = require("cors");
const dotenv = require("dotenv");
const userRoutes = require("./routes/authRoutes");

dotenv.config();

const connectDB = require("./config/db");
const { syncProductRatings } = require("./utils/syncProductRatings");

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

app.use('/api/auth', userRoutes);
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/orders", require("./routes/ordersRoutes"));
app.use("/api/payment", require("./routes/paymentRoutes"));
app.use("/api/analytics", require("./routes/analyticsRoutes"));

//serve frontend in production

if(process.env.NODE_ENV === 'production'){
  const frontendDistPath = path.resolve(
    __dirname,
    "../Frontend/dist",
  );
  app.use(express.static(frontendDistPath));
  
  app.get("/{*splat}", (req, res) => {
    res.sendFile(path.join(frontendDistPath, "index.html"));
  });
} else{
    app.get("/", (req, res) => {
      res.send("API is running...");
    });
}

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  await syncProductRatings();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exitCode = 1;
});