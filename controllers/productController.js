const mongoose = require("mongoose");
const { isURL } = require("validator");
const Product = require("../models/productModel");
const Cart = require("../models/cartModel");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");

const { CATEGORIES } = Product;

// category -> section id on the /products page
const CATEGORY_ANCHORS = {
  Products: "all",
  "Best-selling": "best",
  Home: "home",
  "Car-essentials": "car",
  Drinks: "drinks",
};

// ---------- helpers ----------
const readProduct = (body = {}) => {
  const s = (v) => (typeof v === "string" ? v.trim() : "");
  const values = {
    title: s(body.title),
    image: s(body.image),
    category: s(body.category),
    price: s(body.price),
    description: s(body.description),
  };
  const data = {
    ...values,
    price: Number(values.price.replace(/^R/i, "").replace(/[\s,]/g, "")), // accepts "R1,299"
  };
  return { values, data };
};

const validateProduct = (d) => {
  const errors = {};
  if (!d.title) errors.title = "Please enter a title";
  else if (d.title.length > 120) errors.title = "Title is too long (120 characters max)";

  if (!d.image || !isURL(d.image, { protocols: ["http", "https"], require_protocol: true })) {
    errors.image = "Enter a full image link starting with https://";
  }
  if (!CATEGORIES.includes(d.category)) errors.category = "Please choose a category";
  if (!Number.isFinite(d.price) || d.price <= 0) errors.price = "Enter a valid price, e.g. 199";

  if (!d.description) errors.description = "Please add a description";
  else if (d.description.length > 2000) errors.description = "Description is too long (2000 characters max)";
  return errors;
};

// ---------- public ----------
const getProducts = asyncHandler(async (req, res) => {
  // one query, grouped in memory (fine for a small catalogue; paginate later)
  const all = await Product.find().sort({ createdAt: -1 }).lean();
  const inCategory = (c) => all.filter((p) => p.category === c);

  res.render("products", {
    allProducts: all,
    bestSellingProducts: inCategory("Best-selling"),
    homeProducts: inCategory("Home"),
    carProducts: inCategory("Car-essentials"),
    drinkProducts: inCategory("Drinks"),
  });
});

const getProductsByCategory = asyncHandler(async (req, res) => {
  const anchor = CATEGORY_ANCHORS[req.params.category];
  if (!anchor) throw httpError(404, "Category not found");
  res.redirect(`/products#${anchor}`);
});

const getProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, "Product not found");

  const product = await Product.findById(id).lean();
  if (!product) throw httpError(404, "Product not found");

  res.render("product-detail", { product });
});

// ---------- admin ----------
const addProduct = asyncHandler(async (req, res) => {
  const { values, data } = readProduct(req.body);
  const errors = validateProduct(data);

  if (Object.keys(errors).length) {
    return res.status(400).render("create", { errors, values });
  }

  await Product.create(data); // only whitelisted fields reach the DB
  res.redirect("/products");
});

const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, "Product not found");

  const { data } = readProduct(req.body);
  const update = {};
  for (const key of ["title", "image", "description", "category", "price"]) {
    if (req.body[key] !== undefined) update[key] = data[key];
  }

  try {
    const product = await Product.findByIdAndUpdate(
      id,
      { $set: update },
      { new: true, runValidators: true }
    );
    if (!product) throw httpError(404, "Product not found");
    res.json(product);
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({
        error: Object.values(err.errors).map((e) => e.message).join(", "),
      });
    }
    throw err;
  }
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, "Product not found");

  const product = await Product.findByIdAndDelete(id);
  if (!product) throw httpError(404, "Product not found");

  await Cart.deleteMany({ productId: id }); // no orphan cart rows
  res.json({ message: "Product deleted" });
});

module.exports = {
  getProducts,
  getProductsByCategory,
  getProduct,
  addProduct,
  updateProduct,
  deleteProduct,
};