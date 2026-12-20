const mongoose = require("mongoose");

const CATEGORIES = ["Products", "Best-selling", "Home", "Car-essentials", "Drinks"];

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Please enter a title"], trim: true, maxlength: 120 },
    image: { type: String, required: [true, "Please add an image link"], trim: true },
    description: { type: String, required: [true, "Please add a description"], trim: true, maxlength: 2000 },
    price: { type: Number, required: [true, "Please enter a price"], min: [0, "Price can't be negative"] },
    quantity: { type: Number, default: 1 },
    category: {
      type: String,
      required: true,
      enum: { values: CATEGORIES, message: "Please choose a valid category" },
    },
  },
  { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);

module.exports = Product;
module.exports.CATEGORIES = CATEGORIES;