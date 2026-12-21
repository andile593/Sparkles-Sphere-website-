const mongoose = require("mongoose");

const ORDER_STATUSES = ["Processing", "Delivered", "Cancelled"];

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    cart: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
        title: { type: String, required: true },
        image: { type: String, required: true },
        price: { type: Number, required: true, min: 0 }, // price at time of purchase
        quantity: { type: Number, required: true, min: 1 },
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
    paymentRef: String, // PayFast's pf_payment_id
    paidAt: Date,
    status: { type: String, enum: ORDER_STATUSES, default: "Processing", index: true },
    deliveredAt: Date,
  },
  { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
module.exports.ORDER_STATUSES = ORDER_STATUSES;