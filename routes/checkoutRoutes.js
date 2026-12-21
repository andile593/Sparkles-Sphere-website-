const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { checkout_get, checkout_post, checkout_success } = require("../controllers/checkoutController");
const { notify } = require("../controllers/payfastController");

const router = express.Router();

router.get("/checkout", requireAuth, checkout_get);
router.post("/checkout", requireAuth, checkout_post);
router.get("/checkout/success", requireAuth, checkout_success);
router.post("/payfast/notify", notify); // called by PayFast: no login, verified in the handler

module.exports = router;