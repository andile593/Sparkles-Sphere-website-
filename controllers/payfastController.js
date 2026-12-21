const mongoose = require("mongoose");
const Order = require("../models/orderModel");
const Cart = require("../models/cartModel");
const payfast = require("../utils/payfast");

const notify = async (req, res) => {
  res.sendStatus(200); // PayFast wants an immediate 200, then we verify

  try {
    const data = req.body || {};
    const orderId = data.m_payment_id;

    if (data.merchant_id !== process.env.PAYFAST_MERCHANT_ID) {
      return console.warn("ITN rejected: merchant mismatch");
    }
    if (!payfast.hasValidSignature(data)) {
      return console.warn("ITN rejected: bad signature", orderId);
    }

    const ips = [req.ip, ...String(req.headers["x-forwarded-for"] || "").split(",")];
    if (!(await payfast.isPayFastIp(ips))) {
      return console.warn("ITN rejected: unknown source", ips.join(" | "));
    }

    if (!mongoose.isValidObjectId(orderId)) {
      return console.warn("ITN rejected: bad order id");
    }
    const order = await Order.findById(orderId);
    if (!order) return console.warn("ITN rejected: order not found", orderId);

    const gross = Number(data.amount_gross);
    if (!Number.isFinite(gross) || Math.abs(gross - order.totalCheckoutAmount) > 0.01) {
      return console.warn("ITN rejected: amount mismatch", orderId, gross);
    }

    if (!(await payfast.confirmWithPayFast(data))) {
      return console.warn("ITN rejected: PayFast did not confirm", orderId);
    }

    if (data.payment_status === "COMPLETE") {
      if (order.paymentStatus !== "Paid") {
        order.paymentStatus = "Paid";
        order.paymentRef = data.pf_payment_id;
        order.paidAt = new Date();
        await order.save();
        await Cart.deleteMany({ user: order.user });
      }
    } else if (data.payment_status === "FAILED" && order.paymentStatus === "Pending") {
      order.paymentStatus = "Failed";
      await order.save();
    }
  } catch (err) {
    console.error("ITN error:", err);
  }
};

module.exports = { notify };