const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/userModel");
const Cart = require("../models/cartModel");
const asyncHandler = require("../utils/asyncHandler");
const { sendResetEmail } = require("../utils/mailer");

const maxAge = 3 * 24 * 60 * 60; // seconds

const createToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: maxAge });

const baseCookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};
const cookieOptions = { ...baseCookie, maxAge: maxAge * 1000 };

const hashToken = (t) => crypto.createHash("sha256").update(t).digest("hex");

const handleErrors = (err) => {
  const errors = { email: "", password: "" };
  if (err.message === "incorrect email") errors.email = "That email is not registered";
  if (err.message === "incorrect password") errors.password = "That password is incorrect";
  if (err.code === 11000) errors.email = "That email is already registered";
  if (err.name === "ValidationError") {
    Object.values(err.errors).forEach((e) => {
      errors[e.path] = e.message;
    });
  }
  return errors;
};

// known problems -> 400 with field messages; anything else -> 500
const sendAuthError = (res, err) => {
  const errors = handleErrors(err);
  if (!errors.email && !errors.password) {
    console.error(err);
    return res.status(500).json({
      errors: { email: "", password: "Something went wrong. Please try again." },
    });
  }
  res.status(400).json({ errors });
};

const bothStrings = (...vals) => vals.every((v) => typeof v === "string");

// ---------- pages ----------
module.exports.signup_get = (req, res) => res.render("signup");
module.exports.login_get = (req, res) => res.render("login");

// ---------- signup / login / logout ----------
module.exports.signup_post = async (req, res) => {
  const { email, password } = req.body;
  if (!bothStrings(email, password)) {
    return res.status(400).json({ errors: { email: "Please enter an email", password: "" } });
  }

  try {
    const user = await User.create({ email, password });
    res.cookie("jwt", createToken(user._id), cookieOptions);
    res.status(201).json({ user: user._id });
  } catch (err) {
    sendAuthError(res, err);
  }
};

module.exports.login_post = async (req, res) => {
  const { email, password } = req.body;
  if (!bothStrings(email, password)) {
    return res.status(400).json({ errors: { email: "Please enter an email", password: "" } });
  }

  try {
    const user = await User.login(email, password);
    res.cookie("jwt", createToken(user._id), cookieOptions);

    // merge the guest cart (session) into the user's DB cart
    for (const line of req.session.cart || []) {
      await Cart.updateOne(
        { user: user._id, productId: line.productId },
        { $inc: { quantity: line.quantity } },
        { upsert: true }
      );
    }
    req.session.cart = []; // logged-in carts live in the DB

    res.status(200).json({ user: user._id });
  } catch (err) {
    sendAuthError(res, err);
  }
};

module.exports.logout_get = (req, res) => {
  res.clearCookie("jwt", baseCookie);
  res.redirect("/");
};

// ---------- password reset ----------
module.exports.forgotPassword_get = (req, res) => res.render("forgot-password");

module.exports.forgotPassword_post = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (typeof email !== "string") {
    return res.status(400).json({ error: "Please enter a valid email" });
  }

  const user = await User.findOne({ email });
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    user.resetToken = hashToken(token); // only the hash is stored
    user.resetTokenExpires = Date.now() + 60 * 60 * 1000;
    await user.save();
    await sendResetEmail(user.email, token);
  }
  // same answer whether or not the email exists
  res.json({ message: "If that email is registered, a reset link is on its way." });
});

module.exports.resetPassword_get = (req, res) =>
  res.render("reset-password", { token: req.params.token });

module.exports.resetPassword_post = asyncHandler(async (req, res) => {
  const token = String(req.params.token);
  const { newPassword } = req.body;
  if (typeof newPassword !== "string") {
    return res.status(400).json({ errors: { password: "Please enter a new password" } });
  }

  const user = await User.findOne({
    resetToken: hashToken(token),
    resetTokenExpires: { $gt: Date.now() },
  });
  if (!user) return res.status(400).json({ error: "Invalid or expired reset token" });

  user.password = newPassword;
  user.resetToken = undefined;
  user.resetTokenExpires = undefined;
  try {
    await user.save();
  } catch (err) {
    if (err.name === "ValidationError" && err.errors.password) {
      return res.status(400).json({ errors: { password: err.errors.password.message } });
    }
    throw err;
  }
  res.json({ message: "Password updated. Redirecting to login…" });
});