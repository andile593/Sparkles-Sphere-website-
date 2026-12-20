const mongoose = require("mongoose");
const Order = require("../models/orderModel");
const User = require("../models/userModel");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");
const payfast = require("../utils/payfast");
const { buildCart } = require("./cartController");
const Cart = require("../models/cartModel");

const PROVINCES = [
    "Eastern Cape", "Free State", "Gauteng", "KwaZulu-Natal", "Limpopo",
    "Mpumalanga", "Northern Cape", "North West", "Western Cape",
];

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const readAddress = (b = {}) => ({
    name: str(b.name, 100),
    phone: str(b.phone, 20),
    address: str(b.address, 150),
    area: str(b.area, 80),
    city: str(b.city, 80),
    province: str(b.province, 40),
    zip: str(b.zip, 10),
});

const validateAddress = (a) => {
    const errors = {};
    if (!a.name) errors.name = "Please enter your full name";
    if (!/^[0-9+\s()-]{9,16}$/.test(a.phone)) errors.phone = "Enter a valid phone number";
    if (!a.address) errors.address = "Please enter your street address";
    if (!a.city) errors.city = "Please enter your city";
    if (!PROVINCES.includes(a.province)) errors.province = "Please choose a province";
    if (!/^\d{4}$/.test(a.zip)) errors.zip = "Enter a 4-digit postal code";
    return errors;
};

const checkout_get = asyncHandler(async (req, res) => {
    const { items, totalCheckoutAmount } = await buildCart(req);
    if (!items.length) return res.redirect("/cart");

    const saved = req.user.shippingAddress || {};
    res.render("checkout", {
        items,
        total: totalCheckoutAmount,
        provinces: PROVINCES,
        errors: {},
        values: {
            name: saved.name || "",
            phone: saved.phone || "",
            address: saved.address || "",
            area: saved.area || "",
            city: saved.city || "",
            province: saved.province || "",
            zip: saved.zip || "",
        },
    });
});

const checkout_post = asyncHandler(async (req, res) => {
    if (!payfast.isConfigured()) {
        throw httpError(503, "Payments are not set up yet. Please try again later.");
    }

    const { items, totalCheckoutAmount } = await buildCart(req);
    if (!items.length) return res.redirect("/cart");

    const values = readAddress(req.body);
    const errors = validateAddress(values);
    if (Object.keys(errors).length) {
        return res.status(400).render("checkout", {
            items, total: totalCheckoutAmount, provinces: PROVINCES, values, errors,
        });
    }

    const total = Math.round(totalCheckoutAmount * 100) / 100;

    const order = await Order.create({
        user: req.user._id,
        cart: items.map((i) => ({
            productId: i._id,
            title: i.title,
            image: i.image,
            price: i.price,
            quantity: i.quantity,
        })),
        shippingAddress: { ...values, country: "South Africa", email: req.user.email },
        totalCheckoutAmount: total,
    });


    await User.updateOne(
        { _id: req.user._id },
        { $set: { shippingAddress: { ...values, country: "South Africa", email: req.user.email } } }
    );

    if (payfast.isMock()) {
        order.paymentStatus = "Paid";
        order.paymentRef = `MOCK-${Date.now()}`;
        order.paidAt = new Date();
        await order.save();
        await Cart.deleteMany({ user: req.user._id });
        return res.redirect(`/checkout/success?order=${order._id}`);
    }

    const orderId = String(order._id);
    const [firstName, ...rest] = values.name.split(/\s+/);
    const payment = payfast.buildPayment({
        orderId,
        amount: total,
        itemName: `Sparkles Sphere order ${orderId.slice(-6).toUpperCase()}`,
        firstName,
        lastName: rest.join(" "),
        email: req.user.email,
    });

    res.render("payfast-redirect", {
        action: payment.action,
        fields: payment.fields,
        amount: total.toFixed(2),
    });
});

// display only: an order is marked Paid by the PayFast notification, never here
const checkout_success = asyncHandler(async (req, res) => {
    const id = req.query.order;
    if (!mongoose.isValidObjectId(id)) throw httpError(404, "Order not found");

    const order = await Order.findOne({ _id: id, user: req.user._id }).lean();
    if (!order) throw httpError(404, "Order not found");

    const recent = Date.now() - new Date(order.createdAt).getTime() < 10 * 60 * 1000;
    res.render("checkout-success", {
        order,
        autoRefresh: order.paymentStatus === "Pending" && recent,
    });
});

module.exports = { checkout_get, checkout_post, checkout_success };