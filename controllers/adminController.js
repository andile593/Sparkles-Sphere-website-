const mongoose = require("mongoose");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");

const { ORDER_STATUSES } = Order;

const adminDashboard = asyncHandler(async (req, res) => {
  const base = { paymentStatus: { $ne: "Pending" } }; // hide abandoned checkouts
  const activeStatus = ORDER_STATUSES.includes(req.query.status) ? req.query.status : "";
  const filter = activeStatus ? { ...base, status: activeStatus } : base;

  const [orders, grouped, revenue, productCount] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).limit(100).populate("user", "email").lean(),
    Order.aggregate([{ $match: base }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { paymentStatus: "Paid", status: { $ne: "Cancelled" } } },
      { $group: { _id: null, total: { $sum: "$totalCheckoutAmount" } } },
    ]),
    Product.countDocuments(),
  ]);

  const counts = { all: 0, Processing: 0, Delivered: 0, Cancelled: 0 };
  grouped.forEach(({ _id, n }) => {
    counts[_id] = n;
    counts.all += n;
  });

  res.render("adminDashboard", {
    orders,
    counts,
    activeStatus,
    revenue: revenue[0]?.total || 0,
    productCount,
  });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!mongoose.isValidObjectId(id)) throw httpError(404, "Order not found");
  if (!ORDER_STATUSES.includes(status)) throw httpError(400, "Invalid status");

  const order = await Order.findById(id);
  if (!order) throw httpError(404, "Order not found");

  // only paid orders can be delivered
  if (status === "Delivered" && order.paymentStatus !== "Paid") {
    throw httpError(400, "Only paid orders can be marked as delivered");
  }

  order.status = status;
  order.deliveredAt = status === "Delivered" ? new Date() : undefined;
  await order.save();

  res.json({ message: `Order marked as ${status}`, status: order.status });
});

module.exports = { adminDashboard, updateOrderStatus };