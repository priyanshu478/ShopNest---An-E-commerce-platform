const Product = require("../model/product");
const cloudinary = require("../config/cloudinary");

const CATALOG_SORTS = {
  featured: { createdAt: -1, _id: -1 },
  "price-low": { price: 1, _id: 1 },
  "price-high": { price: -1, _id: 1 },
  "top-rated": { rating: -1, numReviews: -1, _id: 1 },
  "most-reviewed": { numReviews: -1, rating: -1, _id: 1 },
  name: { name: 1, _id: 1 },
};

const parsePositiveInteger = (value, defaultValue, maxValue) => {
  if (value === undefined) {
    return defaultValue;
  }
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null;
  }

  const parsedValue = Number(value);
  return Number.isSafeInteger(parsedValue) &&
    parsedValue > 0 &&
    parsedValue <= maxValue
    ? parsedValue
    : null;
};

const getCatalogProducts = async (req, res) => {
  const pageNumber = parsePositiveInteger(
    req.query.page,
    1,
    Number.MAX_SAFE_INTEGER,
  );
  const pageSize = parsePositiveInteger(req.query.limit, 8, 100);
  const sortBy = req.query.sortBy === undefined ? "featured" : req.query.sortBy;

  if (pageNumber === null || pageSize === null) {
    return res.status(400).json({
      message: "Page must be positive and limit must be between 1 and 100.",
    });
  }
  if (
    typeof sortBy !== "string" ||
    !Object.prototype.hasOwnProperty.call(CATALOG_SORTS, sortBy)
  ) {
    return res.status(400).json({ message: "Unsupported product sort option." });
  }

  const search =
    req.query.search === undefined ? "" : req.query.search;
  const category =
    req.query.category === undefined ? "" : req.query.category;
  const minimumRating =
    req.query.minRating === undefined ? "0" : req.query.minRating;
  const inStockOnly =
    req.query.inStockOnly === undefined ? "false" : req.query.inStockOnly;

  if (
    typeof search !== "string" ||
    search.length > 100 ||
    typeof category !== "string" ||
    category.length > 100
  ) {
    return res.status(400).json({
      message: "Search and category values must be valid strings up to 100 characters.",
    });
  }
  if (
    typeof minimumRating !== "string" ||
    !/^\d+(?:\.\d+)?$/.test(minimumRating) ||
    Number(minimumRating) < 0 ||
    Number(minimumRating) > 5
  ) {
    return res.status(400).json({ message: "Minimum rating must be between 0 and 5." });
  }
  if (inStockOnly !== "true" && inStockOnly !== "false") {
    return res.status(400).json({ message: "In-stock filter must be true or false." });
  }

  const filter = {};
  const normalizedSearch = search.trim();
  if (normalizedSearch) {
    const escapedSearch = normalizedSearch.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&",
    );
    filter.$or = ["name", "category", "description"].map((field) => ({
      [field]: { $regex: escapedSearch, $options: "i" },
    }));
  }
  if (category.trim()) {
    filter.category = category.trim();
  }
  if (Number(minimumRating) > 0) {
    filter.rating = { $gte: Number(minimumRating) };
  }
  if (inStockOnly === "true") {
    filter.stock = { $gt: 0 };
  }

  try {
    const total = await Product.countDocuments(filter);
    const pages = Math.ceil(total / pageSize);
    const page = Math.min(pageNumber, Math.max(pages, 1));
    const [products, categories] = await Promise.all([
      Product.find(filter)
        .sort(CATALOG_SORTS[sortBy])
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean(),
      Product.distinct("category"),
    ]);

    return res.json({
      products,
      total,
      page,
      pages,
      limit: pageSize,
      categories: categories
        .filter((value) => typeof value === "string")
        .sort((first, second) => first.localeCompare(second)),
    });
  } catch (error) {
    console.error("Could not load catalog products:", error);
    return res.status(500).json({ message: "Could not load the product catalog." });
  }
};

const getProducts = async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

const getAdminProducts = async (req, res) => {
  try {
    const products = await Product.find()
      .select("+createdBy")
      .sort({ createdAt: -1 })
      .lean();
    return res.json(products);
  } catch (error) {
    console.error("Could not load admin products:", error);
    return res.status(500).json({ message: "Could not load products." });
  }
};

const getAdminProductById = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
    })
      .select("+createdBy")
      .lean();
    if (!product) {
      return res.status(404).json({
        message: "Product not found or not managed by your account.",
      });
    }
    return res.json(product);
  } catch (error) {
    console.error("Could not load admin product:", error);
    return res.status(500).json({ message: "Could not load the product." });
  }
};

const getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.json(product);
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};

const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;
    const normalizedName = typeof name === "string" ? name.trim() : "";
    const normalizedDescription =
      typeof description === "string" ? description.trim() : "";
    const normalizedCategory =
      typeof category === "string" ? category.trim() : "";
    const normalizedImage =
      typeof req.body.image === "string" ? req.body.image.trim() : "";
    const numericPrice = Number(price);
    const numericStock = Number(stock);

    if (
      !normalizedName ||
      !normalizedDescription ||
      !normalizedCategory ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      stock === undefined ||
      String(stock).trim() === "" ||
      !Number.isSafeInteger(numericStock) ||
      numericStock < 0 ||
      (!req.file && !normalizedImage)
    ) {
      return res.status(400).json({ message: "Enter valid product details and an image." });
    }

    let imageUrl = normalizedImage;

    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path);
      imageUrl = result.secure_url;
    }

    const product = await Product.create({
      name: normalizedName,
      description: normalizedDescription,
      price: numericPrice,
      category: normalizedCategory,
      imageUrl,
      stock: numericStock,
      createdBy: req.user._id,
    });

    return res.status(201).json(product);
  } catch (error) {
    console.error("Could not create product:", error);
    return res.status(500).json({ message: "Could not create the product." });
  }
};

const updateProduct = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
    });
    if (!product) {
      return res.status(404).json({
        message: "Product not found or not managed by your account.",
      });
    }

    const { name, description, price, category, stock } = req.body;
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "Product name cannot be empty." });
      }
      product.name = name.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({ message: "Product description cannot be empty." });
      }
      product.description = description.trim();
    }

    if (category !== undefined) {
      if (typeof category !== "string" || !category.trim()) {
        return res.status(400).json({ message: "Product category cannot be empty." });
      }
      product.category = category.trim();
    }

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({ message: "Product price must be greater than zero." });
      }
      product.price = numericPrice;
    }

    if (stock !== undefined) {
      const numericStock = Number(stock);
      if (
        String(stock).trim() === "" ||
        !Number.isSafeInteger(numericStock) ||
        numericStock < 0
      ) {
        return res.status(400).json({ message: "Stock must be a non-negative whole number." });
      }
      product.stock = numericStock;
    }

    const imageUrl =
      typeof req.body.image === "string" ? req.body.image.trim() : "";
    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path);
      product.imageUrl = result.secure_url;
    } else if (imageUrl) {
      product.imageUrl = imageUrl;
    }

    const updatedProduct = await product.save();
    return res.json(updatedProduct);
  } catch (error) {
    console.error("Could not update product:", error);
    return res.status(500).json({ message: "Could not update the product." });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
    });
    if (!product) {
      return res.status(404).json({
        message: "Product not found or not managed by your account.",
      });
    }
    await product.deleteOne();
    res.json({ message: "Product removed" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  getCatalogProducts,
  getProducts,
  getAdminProducts,
  getAdminProductById,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};