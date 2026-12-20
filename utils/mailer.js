const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

const sendResetEmail = (to, token) =>
  transporter.sendMail({
    from: `"Sparkles Sphere" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Password reset",
    html: `
      <p>Hello,</p>
      <p>We received a request to reset your password. If this wasn't you, ignore this email.</p>
      <p><a href="${process.env.BASE_URL}/reset-password/${token}">Reset your password</a></p>
      <p>This link expires in 1 hour.</p>`,
  });

module.exports = { sendResetEmail };