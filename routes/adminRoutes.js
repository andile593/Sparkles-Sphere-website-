const express = require("express");
const {
  adminDashboard,
  markOrderAsDelivered,
} = require("../controllers/productController");
const { requireAuth, checkRole } = require("../middleware/auth");

const router = express.Router();
const adminOnly = [requireAuth, checkRole("admin")];

router.get("/admin/adminDashboard", adminOnly, adminDashboard);
router.post("/admin/markDelivered/:orderId", adminOnly, markOrderAsDelivered);

module.exports = router;