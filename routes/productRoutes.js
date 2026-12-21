const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");
const { requireAuth, checkRole } = require("../middleware/auth");

const adminOnly = [requireAuth, checkRole("admin")];

router.get("/products", productController.getProducts);
router.get("/products/category/:category", productController.getProductsByCategory);

router.get("/products/create", adminOnly, (req, res) =>
  res.render("create", { errors: {}, values: {} })
);
router.post("/products/create", adminOnly, productController.addProduct);

router.get("/product/:id", productController.getProduct);
router.patch("/products/:id", adminOnly, productController.updateProduct);
router.delete("/products/:id", adminOnly, productController.deleteProduct);

module.exports = router;