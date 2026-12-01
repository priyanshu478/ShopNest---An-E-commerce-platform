const Order = require("../model/Order");
const Product = require("../model/product");
const User = require("../model/User");

const getAdminStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({role : "user"});
    const totalProducts = await Product.countDocuments({});
    const totalOrders = await Order.countDocuments({});

    const orders = await Order.find({});
    const totalEarnings = orders.reduce((acc, order) => acc + order.totalAmount, 0);

    res.status(200).json({
      totalUsers,
      totalProducts,
      totalOrders,
      totalEarnings
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { getAdminStats };