const path = require("path");
const express = require("express");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const connectMongo = require("connect-mongo");
const config = require("./config");

const productRoutes = require("./routes/productRoutes");
const pagesRoutes = require("./routes/pagesRoutes");
const authRoutes = require("./routes/authRoutes");
const cartRoutes = require("./routes/cartRoutes");
const adminRoutes = require("./routes/adminRoutes");
const { checkUser } = require("./middleware/auth");
const checkoutRoutes = require("./routes/checkoutRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const isProd = process.env.NODE_ENV === "production";
const MongoStore = connectMongo.MongoStore || connectMongo.default || connectMongo;

app.set("trust proxy", 1); 
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public"))); 
app.use(morgan(isProd ? "combined" : "dev"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false, 
    store: MongoStore.create({ mongoUrl: config.databaseURL }),
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
    },
  })
);

app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  next();
});
app.use(checkUser);

app.use("/", pagesRoutes);
app.use("/", productRoutes);
app.use("/", cartRoutes);
app.use("/", authRoutes);
app.use("/", adminRoutes);
app.use("/", checkoutRoutes);

app.use((req, res) => res.status(404).send("Page not found"));
app.use(errorHandler); 

module.exports = app;