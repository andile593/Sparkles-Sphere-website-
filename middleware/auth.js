const jwt = require("jsonwebtoken");
const User = require("../models/userModel");

const wantsJson = (req) =>
  req.xhr || req.headers.accept?.includes("application/json");

// Runs on every request: sets req.user and res.locals.user (or null)
const checkUser = async (req, res, next) => {
  req.user = null;
  res.locals.user = null;

  try {
    const token = req.cookies.jwt;
    if (token) {
      const { id } = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(id).select(
        "-password -resetToken -resetTokenExpires"
      );
      req.user = user;
      res.locals.user = user;
    }
  } catch (err) {
    // bad/expired token or DB error: treat as logged out
  }
  next();
};

const requireAuth = (req, res, next) => {
  if (req.user) return next();
  if (wantsJson(req)) return res.status(401).json({ error: "Please log in" });
  res.redirect("/login");
};

const checkRole = (role) => (req, res, next) => {
  if (!req.user) {
    if (wantsJson(req)) return res.status(401).json({ error: "Please log in" });
    return res.redirect("/login");
  }
  if (req.user.role !== role) return res.status(403).send("Forbidden");
  next();
};

module.exports = { requireAuth, checkUser, checkRole };