const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  user: [
    {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
  ],
  cart: [
    {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
      },
      image: {
        type: String,
        required: true
      },
      title: {
        type: String,
        required: true,
      },
      quantity: {
        type: Number,
        required: true,
      },
    ],
    shippingAddress: {
      name: String,
      address: String,
      city: String,
      area: String,
      province: String,
      zip: String,
      country: String,
      phone: String,
      email: String,
    },
    totalCheckoutAmount: { type: Number, required: true, min: 0 },
    paymentStatus: { type: String, enum: ["Pending", "Paid", "Failed"], default: "Pending" },
    status: { type: String, enum: ORDER_STATUSES, default: "Processing", index: true },
    deliveredAt: Date,
  },
  totalCheckoutAmount: {
    type: Number,
    required: true,
  },
  orderDate: {
    type: Date,
    default: Date.now,
  },
  paymentStatus: {
    type: String,
    enum: ["Pending", "Paid", "Failed"],
    default: "Pending",
  },
  paymentRef: String, 
  paidAt: Date,
});

module.exports = Order;
module.exports.ORDER_STATUSES = ORDER_STATUSES;