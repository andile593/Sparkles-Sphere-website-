const nodemailer = require("nodemailer");
const { escape } = require("validator");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

const base = String(process.env.BASE_URL || "").replace(/\/+$/, "");
const sendResetEmail = (to, token) =>
  
  transporter.sendMail({
    from: `"Sparkles Sphere" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Password reset",
    html: `
      <p>Hello,</p>
      <p>We received a request to reset your password. If this wasn't you, ignore this email.</p>
      <p><a href="${base}/reset-password/${token}">Reset your password</a></p>
      <p>This link expires in 1 hour.</p>`,
  });


const oneLine = (s) => String(s).replace(/[\r\n]+/g, " ");

const sendContactEmail = ({ name, email, subject, message }) =>
  transporter.sendMail({
    from: `"Sparkles Sphere website" <${process.env.EMAIL_USER}>`,
    to: process.env.CONTACT_TO || process.env.EMAIL_USER,
    replyTo: email,
    subject: `[Website] ${oneLine(subject || "New enquiry")} (${oneLine(name)})`,
    html: `
      <p><strong>Name:</strong> ${escape(name)}</p>
      <p><strong>Email:</strong> ${escape(email)}</p>
      <p><strong>Subject:</strong> ${escape(oneLine(subject || "-"))}</p>
      <p><strong>Message:</strong><br>${escape(message).replace(/\n/g, "<br>")}</p>`,
  });

module.exports = { sendResetEmail, sendContactEmail }