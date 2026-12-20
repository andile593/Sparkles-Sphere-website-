# Sparkles Sphere

<img width="1897" height="876" alt="Screenshot 2026-12-20 201221" src="https://github.com/user-attachments/assets/45f9bfdc-af57-4fb6-91e7-453fd0946815" />


**A cleaning-services website with a built-in online store: customers can browse services, request quotes, and shop home and car essentials.**

---

## Problem

Small cleaning businesses often have two disconnected pieces: a brochure site that explains the services, and no easy way to sell products or take enquiries online.

- **Customers can't easily see** what's offered or get a quote
- **Product sales happen offline** or through chat apps
- **Owners have no simple admin tool** to manage listings

---

## What It Does

Sparkles Sphere combines a services site and an e-commerce store in one Express app:

- **Services pages** for residential, commercial, construction and rental cleaning
- **Contact and quote form** for new enquiries
- **Online store** with a product catalog, product pages and a shopping cart
- **User accounts** with signup, login and password reset
- **Admin tools** to add and delete products

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Server | Express.js |
| Templating | EJS (server-rendered views and partials) |
| Database | MongoDB with Mongoose |
| Frontend | HTML, CSS (custom design system), vanilla JavaScript |
| Payments | PayFast (in progress) |

---

## Architecture

```
  Browser
     |
     v
+---------------------------+
|  Express.js               |
|  routes -> controllers    |
|  auth + admin middleware  |
+------+-------------+------+
       |             |
       v             v
+-------------+  +----------------+
| EJS views   |  | Mongoose models|
| + partials  |  | User, Product, |
| (nav,footer,|  | Cart, Order    |
|  productCard)  +-------+--------+
+-------------+          |
                         v
                 +---------------+        +-----------------+
                 |   MongoDB     |        | PayFast         |
                 +---------------+        | (checkout, WIP) |
                                          +-----------------+
```

---

## Key Features

- **Responsive design:** mobile-first layout with a slide-out menu, sticky header and sticky "Add to Cart" bar on phones
- **Product catalog:** category sections (Products, Best Selling, Home, Car Essentials) with a reusable card partial
- **Shopping cart:** add items, change quantities, remove items, live totals
- **Authentication:** signup, login, forgot-password and token-based reset-password flows with inline error messages
- **Admin mode:** admins can add products (with a live preview) and delete them
- **Contact form:** customers can request a quote
- **Accessibility basics:** focus rings, labelled form fields, reduced-motion support

---

## Getting Started

**1. Clone the repository**

```bash
git clone https://github.com/andile593/Sparkles-Sphere-website-.git
cd Sparkles-Sphere-website-
```

**2. Install dependencies**

```bash
npm install
```

**3. Set up environment variables**

Create a `.env` file in the project root:

```
PORT=3000
MONGODB_URI=your-mongodb-uri
SESSION_SECRET=your-session-secret
```

**4. Run the app**

```bash
npm start
```

**5. Open** [http://localhost:3000](http://localhost:3000)

**6. Make yourself an admin (optional)**

Admin tools show for users whose `role` is `admin`. Sign up, then set that field on your user in MongoDB.

---

## Roadmap

- [ ] **Checkout:** connect the cart to PayFast
- [ ] **Order history:** orders page restyle and status tracking
- [ ] **Reviews and ratings:** real customer reviews (the product page rating is a placeholder)
- [ ] **Mobile menu polish:** backdrop and Esc-to-close
- [ ] **Quote requests:** save enquiries in the database and email notifications
- [ ] **Tests and CI**

---

## Contributing

Contributions are welcome. Open an issue or submit a pull request.

---

## License

Released under the [MIT License](LICENSE).
