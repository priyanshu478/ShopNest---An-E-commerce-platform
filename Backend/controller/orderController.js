const Order = require("../model/Order");
const myOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user._id })
            .sort({ createdAt: -1 })
            .populate("items.productId", "name price");

        res.status(200).json({ orders });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};

const getOrders = async (req, res) => {
    try {
        const orders = await Order.find()
            .sort({ createdAt: -1 })
            .populate("user", "name email")
            .populate("items.productId", "name price");
        res.status(200).json({ orders });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};

const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const allowedStatuses = ["Pending", "Shipped", "Delivered", "Cancelled"];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ message: "Invalid order status." });
        }
        const order = await Order.findById(req.params.id);
        if(order) {
            order.status = status;
            await order.save();
            res.status(200).json({ message: "Order status updated successfully", order });
        }
        else{
            res.status(404).json({ message: "Order not found" });
        }
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};

const getOrderById = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate("user", "name email").populate("items.productId", "name price");
        if(order) {
            res.status(200).json({ order });
        }
        else{
            res.status(404).json({ message: "Order not found" });
        }
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};

module.exports = { myOrders, getOrders, updateOrderStatus, getOrderById };
