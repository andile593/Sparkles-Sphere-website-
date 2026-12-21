require("dotenv").config();
const mongoose = require("mongoose");
const config = require("./config");
const User = require("./models/userModel");
const Product = require("./models/productModel");

const Order = require("./models/orderModel");

const [adminEmail, adminPassword] = process.argv.slice(2);

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed in production.");
  process.exit(1);
}
if (!adminEmail || !adminPassword) {
  console.error("Usage: node seed.js <admin-email> <admin-password>");
  process.exit(1);
}

const img = (text) =>
  `https://placehold.co/600x600/png?text=${encodeURIComponent(text)}`;

const products = [
  { title: "Microfibre Cloth Set", category: "Home", price: 89, description: "Pack of 6 lint-free microfibre cloths for glass, steel and wood. Washable and reusable.", image: img("Microfibre Cloths") },
  { title: "All-Purpose Cleaner 750ml", category: "Home", price: 65, description: "Streak-free all-purpose spray for kitchens, bathrooms and floors. Fresh citrus scent.", image: img("All-Purpose Cleaner") },
  { title: "Glass & Mirror Spray", category: "Best-selling", price: 55, description: "Quick-dry glass cleaner that leaves windows and mirrors crystal clear.", image: img("Glass Spray") },
  { title: "Bathroom Scrub Brush", category: "Best-selling", price: 79, description: "Heavy-duty scrub brush with a comfortable grip. Reaches tight corners and grout lines.", image: img("Scrub Brush") },
  { title: "Car Wash Shampoo 1L", category: "Car-essentials", price: 119, description: "pH-balanced car shampoo that lifts dirt without stripping wax.", image: img("Car Shampoo") },
  { title: "Dashboard Polish", category: "Car-essentials", price: 99, description: "Restores shine and protects interior plastics from UV fading.", image: img("Dashboard Polish") },
  { title: "Car Drying Towel", category: "Car-essentials", price: 135, description: "Super-absorbent drying towel. Scratch-free on paint and glass.", image: img("Drying Towel") },
  { title: "Floor Mop & Bucket Kit", category: "Products", price: 249, description: "Spin mop with bucket and two replacement heads. Suits tile, vinyl and laminate.", image: img("Mop Kit") },
  { title: "Rubber Gloves (3 pairs)", category: "Products", price: 45, description: "Durable, flock-lined gloves for dishes and cleaning.", image: img("Rubber Gloves") },
  { title: "Sparkling Water 6-Pack", category: "Drinks", price: 69, description: "Six 500ml bottles of sparkling mineral water.", image: img("Sparkling Water") },
];

(async () => {
  await mongoose.connect(config.databaseURL);

  const email = adminEmail.toLowerCase();
  if (await User.findOne({ email })) {
    console.log("Admin already exists:", email);
  } else {
    await User.create({ email, password: adminPassword, role: "admin" });
    console.log("Created admin:", email);
  }

  if ((await Product.countDocuments()) === 0) {
    await Product.insertMany(products);
    console.log(`Inserted ${products.length} products`);
  } else {
    console.log("Products already exist, skipping");
  }

  
if ((await Order.countDocuments()) === 0) {
  const customer = await User.findOne({ role: "user" });
  const items = await Product.find().limit(2);
  if (customer && items.length) {
    await Order.create({
      user: customer._id,
      cart: items.map((p) => ({
        productId: p._id, title: p.title, image: p.image, price: p.price, quantity: 1,
      })),
      shippingAddress: {
        name: "Test Customer", address: "12 Example Street", city: "Johannesburg",
        province: "Gauteng", zip: "2000", country: "South Africa",
        phone: "0820000000", email: customer.email,
      },
      totalCheckoutAmount: items.reduce((sum, p) => sum + p.price, 0),
      paymentStatus: "Paid",
    });
    console.log("Inserted sample order");
  }
}

  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});


