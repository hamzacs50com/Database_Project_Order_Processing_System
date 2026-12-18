# Database_Project_Order_Processing_System# Order Processing System — Online Bookstore

**Alexandria University · Faculty of Engineering · Specialized Scientific Programs**\
**Computer and Communications Program · Database Systems (Fall 2026)**\
**Instructor:** Prof. Dr. Yousry Taha

A full-stack **Order Processing System** (simplified online bookstore) built with **MySQL 8.0+**, **Node.js + Express**, and **React 18 + Vite**. The system enforces data integrity at the database level using normalized 3NF tables, constraints, and MySQL triggers, paired with a responsive editorial UI featuring Light/Dark themes.

---

## Tech Stack

* **Database:** MySQL 8.0+ (3NF relational schema, `CHECK` constraints, `ENUM` types, foreign keys, indexes, and 3 triggers)
* **Backend:** Node.js, Express, `mysql2`, `bcryptjs`, `jsonwebtoken` (JWT), `cors`, `dotenv`
* **Frontend:** React 18, Vite, custom CSS design system (`Playfair Display`, `Plus Jakarta Sans`, `Inter`), Light/Dark theme toggle

---

## Project Structure

```text
Database_Project_Order_Processing_System/
├── database/
│   ├── schema.sql          # 10 normalized 3NF tables, PK/FK constraints, CHECK rules, indexes
│   ├── triggers.sql        # 3 MySQL triggers for stock protection, auto-reorder & confirmation
│   └── seed.sql            # Sample data (12 books, 5 publishers, 14 authors, 8 users, orders)
├── backend/
│   ├── src/
│   │   ├── db.js           # MySQL connection pool
│   │   ├── server.js       # Express entry point
│   │   ├── middleware/
│   │   │   └── auth.js     # JWT authentication & role authorization (Admin / Customer)
│   │   └── routes/
│   │       ├── auth.js     # Signup, login, profile update, logout (clears cart)
│   │       ├── books.js    # Search, list, create, and update books
│   │       ├── cart.js     # Shopping cart management
│   │       ├── orders.js   # Checkout transaction, customer past orders, publisher orders
│   │       └── reports.js  # All 5 Admin analytics reports
│   ├── .env.example        # Environment variables template
│   └── package.json
├── frontend/
│   ├── src/                # React pages, components, Light/Dark themes, 3D book covers
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── Order_Processing_System_Project_Report.pdf   # Full academic report (ERD, schema, UI logic)
├── .gitignore
└── README.md
```

---

## Core Features

### Admin & Database (Part 1)

* **Book & Publisher Management:** Add and update books with ISBN, title, multiple authors, publisher details, publication year, selling price, category (`Science`, `Art`, `Religion`, `History`, `Geography`), stock quantity, and reorder threshold.
* **Automated Inventory Triggers:**
  * `trg_books_before_update_non_negative` (`BEFORE UPDATE` on `Books`): Blocks any update that would push `stock_quantity` below `0` via `SIGNAL SQLSTATE '45000'`.
  * `trg_books_after_update_auto_reorder` (`AFTER UPDATE` on `Books`): Automatically inserts a `Pending` replenishment order (constant quantity: `20` copies) into `Publisher_Orders` whenever stock drops from `>= threshold` to `< threshold`.
  * `trg_publisher_orders_after_update_confirm` (`AFTER UPDATE` on `Publisher_Orders`): Automatically adds `NEW.quantity` back to `Books.stock_quantity` when a `Pending` order is marked `Confirmed`.
* **Advanced Search:** Search books by ISBN, title, category, author, or publisher with live stock availability.
* **5 Admin Reports:**
  1. Total sales within a custom date range.
  2. Top 5 customers over the last 3 months.
  3. Top 3 selling books in a selected category.
  4. Total replenishment order count for a specific book.
  5. Pending publisher orders awaiting confirmation.

### Customer Experience (Part 2)

* **Account Management:** Sign up, log in with JWT authentication, edit profile details (including password), and log out (automatically clears the active shopping cart).
* **Modern Storefront:** Browse books in grid or table view, Light (Ivory) / Dark (Obsidian) theme toggle, 3D-styled book cards, quick-view modal with publisher info and stock meter.
* **Shopping Cart & Checkout:** Add/remove items, view item and total prices, interactive credit card preview with **Luhn** and `MM/YY` expiry validation, and transactional stock deduction.
* **Order History:** View detailed past customer orders and line items.

---

## Database Tables (`bookstore_ops`)

The schema contains **10 normalized tables**: `Users` · `Publishers` · `Books` · `Authors` · `Book_Authors` · `Publisher_Orders` · `Shopping_Carts` · `Cart_Items` · `Customer_Orders` · `Customer_Order_Items`

---

## Setup Instructions (Local)

### Prerequisites

* **MySQL 8.0+**
* **Node.js 18+** & **npm**

### 1. Database Setup

Ensure MySQL Server is running on port `3306`, then run the SQL scripts in order:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/triggers.sql
mysql -u root -p < database/seed.sql
```

*(Alternatively, execute each file in order using VS Code Database Client or MySQL Command Line Client via `SOURCE`.)*

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your local MySQL credentials and a JWT_SECRET
npm install
npm run dev
```

The API server runs at **`http://localhost:5000`** (test with `http://localhost:5000/api/books`).

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The React app runs at **`http://localhost:5173`**.

*(Note on Windows PowerShell: if `npm` scripts are blocked, run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` once.)*

---

## Demo Accounts

All seeded accounts share the password: **`password123`**

| Role | Username | Description |
| :--- | :--- | :--- |
| **Admin** | `admin` | Full access to Books, Publisher Orders & Reports |
| **Admin** | `admin_manager` | Secondary administrator account |
| **Customer** | `sara_hassan` | Top-spending customer in the last 3 months |
| **Customer** | `ahmed_ali` | Customer with existing order history |

### Test Credit Card (Luhn-Valid)

* **Card Number:** `4532 0151 1283 0366`
* **Expiry Date:** `08/28`

---

## Main API Endpoints

| Area | Method & Route | Description |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/logout` | Registration, login & logout (clears cart) |
| **Profile** | `GET /api/auth/profile` · `PUT /api/auth/profile` | View & update account info / password |
| **Books** | `GET /api/books` · `POST /api/books` · `PUT /api/books/:isbn` | Search/list books; Admin add/update |
| **Cart** | `GET /api/cart` · `POST /api/cart/items` · `DELETE /api/cart/items/:isbn` | Manage shopping cart |
| **Orders** | `POST /api/orders/checkout` · `GET /api/orders/my-orders` | Checkout transaction & order history |
| **Publisher Orders** | `GET /api/orders/publisher` · `PUT /api/orders/publisher/:id/confirm` | View & confirm replenishment orders (Admin) |
| **Reports** | `GET /api/reports/*` | Sales, top customers, top books, reorder count, pending orders (Admin) |

---

## Team Members & Contributions

| Student Name | ID | Role & Contribution |
| :--- | :--- | :--- |
| **Mariam Ayman** | `9039` | Database Design & Triggers (`schema.sql`, `triggers.sql`) |
| **Hamza Abdel Aziz Hamza** | `9290` | Backend API & Integration (Node.js/Express, JWT, checkout transactions) |
| **Mohamed Ahmed Hamza** | `9460` | Frontend UI (Customer pages, Light/Dark themes, 3D book covers) |
| **Ibrahim Emad El Damy** | `9247` | Admin Dashboard, Reports, `seed.sql` & end-to-end testing |