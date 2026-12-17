const express = require('express');
const pool = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All reports are Admin Only (Part 1, II.6)
router.use(authenticateToken, requireAdmin);

// 6.a Total sales for books in a specific time period
router.get('/sales', async (req, res) => {
  const { startDate, endDate } = req.query;
  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'startDate and endDate (YYYY-MM-DD) are required.' });
  }

  try {
    const [summary] = await pool.query(
      `SELECT
         COALESCE(SUM(coi.quantity), 0) AS total_books_sold,
         COALESCE(SUM(coi.quantity * coi.unit_price), 0.00) AS total_revenue,
         COUNT(DISTINCT co.order_id) AS total_orders
       FROM Customer_Orders co
       JOIN Customer_Order_Items coi ON co.order_id = coi.order_id
       WHERE DATE(co.order_date) BETWEEN ? AND ?`,
      [startDate, endDate]
    );

    const [breakdown] = await pool.query(
      `SELECT b.isbn, b.title, SUM(coi.quantity) AS copies_sold,
              SUM(coi.quantity * coi.unit_price) AS revenue
       FROM Customer_Orders co
       JOIN Customer_Order_Items coi ON co.order_id = coi.order_id
       JOIN Books b ON coi.isbn = b.isbn
       WHERE DATE(co.order_date) BETWEEN ? AND ?
       GROUP BY b.isbn, b.title
       ORDER BY revenue DESC`,
      [startDate, endDate]
    );

    res.json({ summary: summary[0], breakdown });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate sales report.' });
  }
});

// 6.b Top 5 Customers (For the Last 3 Months)
router.get('/top-customers', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.user_id, u.username,
              CONCAT(u.first_name, ' ', u.last_name) AS full_name,
              u.email,
              COUNT(co.order_id) AS order_count,
              SUM(co.total_price) AS total_spent
       FROM Users u
       JOIN Customer_Orders co ON u.user_id = co.user_id
       WHERE co.order_date >= DATE_SUB(NOW(), INTERVAL 3 MONTH)
       GROUP BY u.user_id, u.username, u.first_name, u.last_name, u.email
       ORDER BY total_spent DESC
       LIMIT 5`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate top customers report.' });
  }
});

// 6.c Top 3 Selling Books in specific Category
router.get('/top-books', async (req, res) => {
  const { category } = req.query;
  const valid = ['Science', 'Art', 'Religion', 'History', 'Geography'];
  if (!category || !valid.includes(category)) {
    return res.status(400).json({ error: `Valid category required: ${valid.join(', ')}` });
  }

  try {
    const [rows] = await pool.query(
      `SELECT b.isbn, b.title, b.category, b.selling_price,
              COALESCE(SUM(coi.quantity), 0) AS total_copies_sold
       FROM Books b
       LEFT JOIN Customer_Order_Items coi ON b.isbn = coi.isbn
       WHERE b.category = ?
       GROUP BY b.isbn, b.title, b.category, b.selling_price
       ORDER BY total_copies_sold DESC, b.title ASC
       LIMIT 3`,
      [category]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate top books report.' });
  }
});

// 6.d Total Number of Times a Specific Book Has Been Ordered (Replenishment orders)
router.get('/book-replenishments', async (req, res) => {
  const { isbn } = req.query;
  if (!isbn) {
    return res.status(400).json({ error: 'ISBN query parameter is required.' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT b.isbn, b.title,
              COUNT(po.order_id) AS times_ordered,
              COALESCE(SUM(po.quantity), 0) AS total_units_ordered
       FROM Books b
       LEFT JOIN Publisher_Orders po ON b.isbn = po.isbn
       WHERE b.isbn = ?
       GROUP BY b.isbn, b.title`,
      [isbn.trim()]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Book not found.' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate replenishment count report.' });
  }
});

// 6.e Pending (Unconfirmed) Publisher Orders
router.get('/pending-orders', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT po.order_id, po.isbn, b.title, po.quantity, po.order_date
       FROM Publisher_Orders po
       JOIN Books b ON po.isbn = b.isbn
       WHERE po.status = 'Pending'
       ORDER BY po.order_date ASC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate pending orders report.' });
  }
});

module.exports = router;
