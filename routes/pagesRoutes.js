const express = require("express");
const router = express.Router();
const Product = require("../models/productModel");
const asyncHandler = require("../utils/asyncHandler");
const { contact_get, contact_post } = require("../controllers/contactController");

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const newProducts = await Product.find().sort({ createdAt: -1 }).limit(4).lean();
    res.render("index", { newProducts });
  })
);

router.get("/services", (req, res) => res.render("services"));
router.get("/about", (req, res) => res.render("about"));
router.get("/contact", contact_get);
router.post("/contact", contact_post);

module.exports = router;