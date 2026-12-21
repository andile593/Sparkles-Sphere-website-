const { isEmail } = require("validator");
const asyncHandler = require("../utils/asyncHandler");
const { sendContactEmail } = require("../utils/mailer");

const contact_get = (req, res) => {
  res.render("contact", {
    success: req.query.sent ? "Thanks! We've received your message and will be in touch." : undefined,
  });
};

const contact_post = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  const ok =
    [name, email, message].every((v) => typeof v === "string" && v.trim()) &&
    isEmail(String(email).trim());

  if (!ok) {
    return res.status(400).render("contact", {
      error: "Please enter your name, a valid email and a message.",
    });
  }

  await sendContactEmail({
    name: name.trim().slice(0, 100),
    email: email.trim(),
    subject: typeof subject === "string" ? subject.trim().slice(0, 150) : "",
    message: message.trim().slice(0, 5000),
  });

  res.redirect("/contact?sent=1");
});

module.exports = { contact_get, contact_post };