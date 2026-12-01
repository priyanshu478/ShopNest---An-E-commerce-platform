const path = require("path");
const dotenv = require("dotenv");
dotenv.config({ path: path.join(__dirname, ".env") });

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./model/User");
const Product = require("./model/product");
const Order = require("./model/Order");
const { syncProductRatings } = require("./utils/syncProductRatings");

const seedDatabase = async () => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed demo data in production.");
  }
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from Backend/.env.");
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);

    const userSeedData = [
      {
        name: "Demo Admin",
        email: "admin@example.com",
        password: "AdminPass123!",
        role: "admin",
        verified: true,
      },
      {
        name: "Demo Customer",
        email: "customer@example.com",
        password: "CustomerPass123!",
        role: "user",
        verified: true,
      },
    ];
    const usersByEmail = {};

    for (const userData of userSeedData) {
      const password = await bcrypt.hash(userData.password, 10);
      const user = await User.findOneAndUpdate(
        { email: userData.email },
        { $setOnInsert: { ...userData, password } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      usersByEmail[user.email] = user;
    }

    const productSeedData = [
      {
        name: "Wireless Headphones",
        description: "Over-ear Bluetooth headphones with cushioned ear cups.",
        price: 79.99,
        category: "Electronics",
        imageUrl: "https://placehold.co/600x400?text=Wireless+Headphones",
        stock: 25,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Everyday Backpack",
        description: "Lightweight backpack with a padded laptop compartment.",
        price: 49.99,
        category: "Accessories",
        imageUrl: "https://placehold.co/600x400?text=Everyday+Backpack",
        stock: 40,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Stainless Steel Bottle",
        description: "Reusable insulated bottle for hot and cold drinks.",
        price: 19.99,
        category: "Home",
        imageUrl: "https://placehold.co/600x400?text=Steel+Bottle",
        stock: 60,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Minimal Desk Lamp",
        description: "A compact adjustable lamp for a calm, focused workspace.",
        price: 34.99,
        category: "Home",
        imageUrl:
          "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
        stock: 28,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Everyday Sneakers",
        description: "Lightweight everyday sneakers with a comfortable fit.",
        price: 64.99,
        category: "Footwear",
        imageUrl:
          "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
        stock: 32,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Ceramic Coffee Mug",
        description: "A sturdy ceramic mug for your favorite hot drinks.",
        price: 14.99,
        category: "Home",
        imageUrl:
          "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=80",
        stock: 50,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Classic Wristwatch",
        description: "A clean, versatile watch designed for everyday wear.",
        price: 89.99,
        category: "Accessories",
        imageUrl:
          "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
        stock: 18,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Instant Camera",
        description: "A playful instant camera for capturing everyday moments.",
        price: 99.99,
        category: "Electronics",
        imageUrl:
          "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80",
        stock: 14,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Canvas Tote Bag",
        description: "A roomy reusable tote for errands, books, and daily essentials.",
        price: 29.99,
        category: "Accessories",
        imageUrl:
          "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80",
        stock: 35,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Everyday Sunglasses",
        description: "Classic sunglasses with a lightweight frame.",
        price: 24.99,
        category: "Accessories",
        imageUrl:
          "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80",
        stock: 42,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Cotton Hoodie",
        description: "A soft cotton-blend layer for relaxed everyday comfort.",
        price: 44.99,
        category: "Clothing",
        imageUrl:
          "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80",
        stock: 24,
        rating: 0,
        numReviews: 0,
      },
    ];
    const productsByName = {};

    for (const productData of productSeedData) {
      const product = await Product.findOneAndUpdate(
        { name: productData.name },
        { $setOnInsert: productData },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      productsByName[product.name] = product;
    }

    const customer = usersByEmail["customer@example.com"];
    const headphones = productsByName["Wireless Headphones"];
    const bottle = productsByName["Stainless Steel Bottle"];
    const paymentId = "seed-payment-demo-001";

    await Order.findOneAndUpdate(
      { paymentId },
      {
        $setOnInsert: {
          user: customer._id,
          items: [
            { productId: headphones._id, qty: 1, price: headphones.price },
            { productId: bottle._id, qty: 2, price: bottle.price },
          ],
          totalAmount: headphones.price + bottle.price * 2,
          address: {
            fullName: customer.name,
            street: "123 Demo Street",
            city: "Sample City",
            postalCode: "12345",
            country: "India",
          },
          paymentId,
        },
        $set: { status: "Delivered" },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );

    await syncProductRatings();
    console.log("Seed data ensured: 2 users, 11 products, and 1 order.");
    console.log("New demo accounts: admin@example.com / AdminPass123!");
    console.log("New demo accounts: customer@example.com / CustomerPass123!");
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase().catch((error) => {
  console.error("Seeding failed:", error);
  process.exitCode = 1;
});
