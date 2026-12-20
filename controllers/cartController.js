const mongoose = require("mongoose");
const Product = require("../models/productModel");
const Cart = require("../models/cartModel");
const asyncHandler = require("../utils/asyncHandler");

// ---- storage: DB for users, session for guests ----
const getLines = async (req) => {
  if (req.user) {
    const rows = await Cart.find({ user: req.user._id });
    return rows.map((r) => ({ productId: r.productId.toString(), quantity: r.quantity }));
  }
  return req.session.cart || [];
};

const setQuantity = async (req, productId, quantity) => {
  if (req.user) {
    if (quantity < 1) {
      await Cart.deleteOne({ user: req.user._id, productId });
    } else {
      await Cart.updateOne(
        { user: req.user._id, productId },
        { $set: { quantity } },
        { upsert: true }
      );
    }
    return;
  }
  const cart = req.session.cart || [];
  const line = cart.find((l) => l.productId === productId);
  if (quantity < 1) req.session.cart = cart.filter((l) => l.productId !== productId);
  else if (line) line.quantity = quantity;
  else cart.push({ productId, quantity });
  req.session.cart = req.session.cart || cart;
};

// ---- read model: live product data + totals ----
const buildCart = async (req) => {
  const lines = await getLines(req);
  const products = await Product.find({ _id: { $in: lines.map((l) => l.productId) } });
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const items = lines
    .filter((l) => byId.has(l.productId))
    .map((l) => {
      const p = byId.get(l.productId);
      return { _id: l.productId, title: p.title, image: p.image, price: p.price, quantity: l.quantity };
    });

  return {
    items,
    totalCheckoutAmount: items.reduce((s, i) => s + i.price * i.quantity, 0),
    totalItems: items.reduce((s, i) => s + i.quantity, 0),
  };
};

// ---- handlers ----
const addToCart = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id) || !(await Product.exists({ _id: id }))) {
    return res.status(404).json({ message: "Product not found" });
  }
  const lines = await getLines(req);
  const current = lines.find((l) => l.productId === id)?.quantity || 0;
  await setQuantity(req, id, current + 1);

  const { totalItems } = await buildCart(req);
  res.json({ message: "Product added to cart", totalItems });
});

const getCartData = asyncHandler(async (req, res) => {
  const { items, totalCheckoutAmount } = await buildCart(req);
  res.render("cart", { carts: items, totalCheckoutAmount });
});

const updateCart = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: "Invalid product" });

  const lines = await getLines(req);
  if (!lines.some((l) => l.productId === id)) {
    return res.status(404).json({ message: "Item not in cart" });
  }
  const quantity = Math.min(99, Math.max(1, parseInt(req.body.quantity, 10) || 1));
  await setQuantity(req, id, quantity);

  const { totalCheckoutAmount, totalItems } = await buildCart(req);
  res.json({ totalCheckoutAmount, totalItems });
});

const removeCartData = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: "Invalid product" });

  await setQuantity(req, id, 0);
  const { totalCheckoutAmount, totalItems } = await buildCart(req);
  res.json({ totalCheckoutAmount, totalItems });
});

module.exports = { addToCart, getCartData, updateCart, removeCartData, buildCart };