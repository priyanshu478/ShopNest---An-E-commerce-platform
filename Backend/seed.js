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
        imageUrl:
          "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
        stock: 25,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Everyday Backpack",
        description: "Lightweight backpack with a padded laptop compartment.",
        price: 49.99,
        category: "Accessories",
        imageUrl:
          "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
        stock: 40,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Stainless Steel Bottle",
        description: "Reusable insulated bottle for hot and cold drinks.",
        price: 19.99,
        category: "Home",
        imageUrl:
          "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80",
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
      {
        name: "Basmati Rice (5 kg)",
        description: "Long-grain basmati rice, ideal for biryani and everyday meals.",
        price: 549,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80",
        stock: 30,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Whole Wheat Flour (5 kg)",
        description: "Stone-ground whole wheat flour for soft rotis and homemade breads.",
        price: 269,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80",
        stock: 35,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Toor Dal (1 kg)",
        description: "Everyday split pigeon peas, cleaned and ready to cook.",
        price: 169,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1786301326154-3e040dc8db60?auto=format&fit=crop&w=800&q=80",
        stock: 40,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Sunflower Oil (1 L)",
        description: "Light cooking oil for frying, sauteing, and everyday recipes.",
        price: 149,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=800&q=80",
        stock: 28,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Fresh Milk (1 L)",
        description: "Chilled full-cream milk for tea, coffee, and breakfast.",
        price: 68,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=80",
        stock: 24,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Farm Eggs (12 pack)",
        description: "A dozen fresh eggs, packed carefully for your weekly shop.",
        price: 99,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1518569656558-1f25e69d93d7?auto=format&fit=crop&w=800&q=80",
        stock: 20,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Whole Wheat Bread (400 g)",
        description: "Soft sliced whole wheat bread for toast and sandwiches.",
        price: 45,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
        stock: 18,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Apples (1 kg)",
        description: "Crisp, sweet apples selected for snacking and lunchboxes.",
        price: 179,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=80",
        stock: 22,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Bananas (1 kg)",
        description: "Naturally sweet bananas, perfect for breakfast or a quick snack.",
        price: 59,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80",
        stock: 25,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Tomatoes (1 kg)",
        description: "Ripe tomatoes for salads, curries, and homemade sauces.",
        price: 39,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1582284540020-8acbe03f4924?auto=format&fit=crop&w=800&q=80",
        stock: 20,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Baby Spinach (200 g)",
        description: "Tender leafy spinach, washed and ready for your favorite dishes.",
        price: 35,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80",
        stock: 16,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Plain Yogurt (400 g)",
        description: "Smooth plain yogurt to enjoy with meals or fresh fruit.",
        price: 45,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=800&q=80",
        stock: 18,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Masala Chai Tea (250 g)",
        description: "A fragrant black tea blend with warming Indian spices.",
        price: 135,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
        stock: 26,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Orange Juice (1 L)",
        description: "Refreshing orange juice for breakfast and anytime sipping.",
        price: 119,
        category: "Groceries",
        imageUrl:
          "https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=800&q=80",
        stock: 15,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Portable Bluetooth Speaker",
        description: "Compact wireless speaker with clear sound for home or travel.",
        price: 2499,
        category: "Electronics",
        imageUrl:
          "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80",
        stock: 20,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Smart Fitness Watch",
        description: "Track daily activity, workouts, and notifications on the go.",
        price: 3499,
        category: "Electronics",
        imageUrl:
          "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
        stock: 16,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Cotton Bedsheet Set",
        description: "Soft double-bed bedsheet set with matching pillow covers.",
        price: 1499,
        category: "Home",
        imageUrl:
          "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=800&q=80",
        stock: 14,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Non-Stick Cookware Set",
        description: "Everyday cookware set with easy-clean non-stick surfaces.",
        price: 2799,
        category: "Kitchen",
        imageUrl:
          "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80",
        stock: 12,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Non-Slip Yoga Mat",
        description: "Cushioned exercise mat for yoga, stretching, and home workouts.",
        price: 799,
        category: "Sports & Fitness",
        imageUrl:
          "https://images.unsplash.com/photo-1599901860904-17e6ed7083a0?auto=format&fit=crop&w=800&q=80",
        stock: 22,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Everyday Face Cleanser",
        description: "Gentle daily face cleanser for a fresh, comfortable feel.",
        price: 349,
        category: "Beauty & Personal Care",
        imageUrl:
          "https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?auto=format&fit=crop&w=800&q=80",
        stock: 30,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Hardcover Reading Journal",
        description: "A durable lined journal for notes, plans, and reading lists.",
        price: 299,
        category: "Books & Stationery",
        imageUrl:
          "https://images.unsplash.com/photo-1501618669935-18b6ecb13d6d?auto=format&fit=crop&w=800&q=80",
        stock: 25,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Creative Building Blocks",
        description: "Colorful building blocks for imaginative play and learning.",
        price: 999,
        category: "Toys & Games",
        imageUrl:
          "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=800&q=80",
        stock: 18,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Plush Dog Chew Toy",
        description: "Soft, lightweight toy for supervised play with your dog.",
        price: 399,
        category: "Pet Supplies",
        imageUrl:
          "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=800&q=80",
        stock: 20,
        rating: 0,
        numReviews: 0,
      },
      {
        name: "Insulated Travel Mug",
        description: "Reusable travel mug to keep your drinks warm while commuting.",
        price: 599,
        category: "Accessories",
        imageUrl:
          "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80",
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
      if (
        typeof product.imageUrl === "string" &&
        product.imageUrl.startsWith("https://placehold.co/") &&
        !productData.imageUrl.startsWith("https://placehold.co/")
      ) {
        product.imageUrl = productData.imageUrl;
        await product.save();
      }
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
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase().catch((error) => {
  console.error("Seeding failed:", error);
  process.exitCode = 1;
});
