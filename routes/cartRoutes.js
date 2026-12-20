const express = require("express");
const {
  addToCart,
  updateCart,
  getCartData,
  removeCartData,
} = require("../controllers/cartController");

const router = express.Router();

router.get("/cart", getCartData);
router.post("/cart/add-to-cart/:id", addToCart);
router.post("/cart/update/:id", updateCart);
router.post("/cart/remove/:id", removeCartData);

module.exports = router;