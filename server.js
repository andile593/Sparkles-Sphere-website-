require("dotenv").config();

const mongoose = require("mongoose");
const config = require("./config");

const missing = ["JWT_SECRET", "SESSION_SECRET"].filter((k) => !process.env[k]);
if (missing.length) {
  console.error("Missing environment variables:", missing.join(", "));
  process.exit(1);
}
if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !process.env.BASE_URL) {
  console.warn("EMAIL_USER / EMAIL_PASS / BASE_URL not set: password reset emails will fail");
}

const app = require("./app"); 
const PORT = process.env.PORT || 3000;

mongoose.set("strictQuery", false);
mongoose
  .connect(config.databaseURL)
  .then(() => {
    app.listen(PORT, () => console.log("connected to db & listening on port", PORT));
  })
  .catch((error) => {
    console.error("DB connection failed:", error);
    process.exit(1);
  });