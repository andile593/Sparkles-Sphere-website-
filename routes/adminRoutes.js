const express = require("express");
const { adminDashboard, updateOrderStatus } = require("../controllers/adminController");
const { requireAuth, checkRole } = require("../middleware/auth");

const router = express.Router();
const adminOnly = [requireAuth, checkRole("admin")];

router.get("/admin/adminDashboard", adminOnly, adminDashboard);
router.post("/admin/orders/:id/status", adminOnly, updateOrderStatus);

module.exports = router;