-- Order Processing System - Database Schema (MySQL 8.0+)
-- Alexandria University - Faculty of Engineering - Fall 2026

DROP DATABASE IF EXISTS bookstore_ops;
CREATE DATABASE bookstore_ops CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bookstore_ops;

-- 1. Users (Admins and Customers)
CREATE TABLE Users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'Customer') NOT NULL DEFAULT 'Customer',
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone_number VARCHAR(25) NOT NULL,
    shipping_address VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Publishers
CREATE TABLE Publishers (
    publisher_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    address VARCHAR(255) NOT NULL,
    phone_number VARCHAR(25) NOT NULL
);

-- 3. Books
CREATE TABLE Books (
    isbn VARCHAR(20) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    publisher_id INT NOT NULL,
    publication_year INT NOT NULL,
    selling_price DECIMAL(10, 2) NOT NULL,
    category ENUM('Science', 'Art', 'Religion', 'History', 'Geography') NOT NULL,
    stock_quantity INT NOT NULL DEFAULT 0,
    threshold INT NOT NULL,
    CONSTRAINT fk_books_publisher FOREIGN KEY (publisher_id)
        REFERENCES Publishers(publisher_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_books_price CHECK (selling_price > 0),
    CONSTRAINT chk_books_stock CHECK (stock_quantity >= 0),
    CONSTRAINT chk_books_threshold CHECK (threshold >= 0),
    CONSTRAINT chk_books_year CHECK (publication_year >= 1450 AND publication_year <= 2100)
);

-- 4. Authors & Book_Authors (handles multi-author books in 3NF)
CREATE TABLE Authors (
    author_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE Book_Authors (
    isbn VARCHAR(20) NOT NULL,
    author_id INT NOT NULL,
    PRIMARY KEY (isbn, author_id),
    CONSTRAINT fk_ba_book FOREIGN KEY (isbn)
        REFERENCES Books(isbn)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_ba_author FOREIGN KEY (author_id)
        REFERENCES Authors(author_id)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- 5. Publisher Orders (Replenishment orders from publishers)
CREATE TABLE Publisher_Orders (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    isbn VARCHAR(20) NOT NULL,
    quantity INT NOT NULL,
    order_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status ENUM('Pending', 'Confirmed') NOT NULL DEFAULT 'Pending',
    confirmed_at DATETIME NULL,
    CONSTRAINT fk_po_book FOREIGN KEY (isbn)
        REFERENCES Books(isbn)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_po_quantity CHECK (quantity > 0)
);

-- 6. Shopping Carts & Cart Items
CREATE TABLE Shopping_Carts (
    cart_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_cart_user FOREIGN KEY (user_id)
        REFERENCES Users(user_id)
        ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE Cart_Items (
    cart_id INT NOT NULL,
    isbn VARCHAR(20) NOT NULL,
    quantity INT NOT NULL,
    PRIMARY KEY (cart_id, isbn),
    CONSTRAINT fk_ci_cart FOREIGN KEY (cart_id)
        REFERENCES Shopping_Carts(cart_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_ci_book FOREIGN KEY (isbn)
        REFERENCES Books(isbn)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_ci_quantity CHECK (quantity > 0)
);

-- 7. Customer Orders & Order Items (Sales Transactions)
CREATE TABLE Customer_Orders (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    order_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total_price DECIMAL(10, 2) NOT NULL,
    card_last4 CHAR(4) NOT NULL,
    card_expiry CHAR(5) NOT NULL,
    CONSTRAINT fk_co_user FOREIGN KEY (user_id)
        REFERENCES Users(user_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_co_total CHECK (total_price >= 0)
);

CREATE TABLE Customer_Order_Items (
    order_id INT NOT NULL,
    isbn VARCHAR(20) NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (order_id, isbn),
    CONSTRAINT fk_coi_order FOREIGN KEY (order_id)
        REFERENCES Customer_Orders(order_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_coi_book FOREIGN KEY (isbn)
        REFERENCES Books(isbn)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_coi_quantity CHECK (quantity > 0),
    CONSTRAINT chk_coi_price CHECK (unit_price > 0)
);

-- Helpful indexes for search and reporting
CREATE INDEX idx_books_title ON Books(title);
CREATE INDEX idx_books_category ON Books(category);
CREATE INDEX idx_co_date ON Customer_Orders(order_date);
CREATE INDEX idx_po_status ON Publisher_Orders(status);
