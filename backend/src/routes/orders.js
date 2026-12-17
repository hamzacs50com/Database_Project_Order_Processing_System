const express = require('express');
const pool = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/orders/my - Customer past orders in detail (Part 2, #5)
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const [orders] = await pool.query(
      `SELECT order_id, order_date, total_price, card_last4
       FROM Customer_Orders
       WHERE user_id = ?
       ORDER BY order_date DESC`,
      [req.user.user_id]
    );

    if (orders.length === 0) return res.json([]);

    const orderIds = orders.map(o => o.order_id);
    const [items] = await pool.query(
      `SELECT coi.order_id, coi.isbn, b.title, coi.quantity, coi.unit_price
       FROM Customer_Order_Items coi
       JOIN Books b ON coi.isbn = b.isbn
       WHERE coi.order_id IN (?)`,
      [orderIds]
    );

    const itemsByOrder = {};
    for (const item of items) {
      if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
      itemsByOrder[item.order_id].push(item);
    }

    const detailed = orders.map(o => ({
      ...o,
      items: itemsByOrder[o.order_id] || []
    }));

    res.json(detailed);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load past orders.', details: err.message });
  }
});

// GET /api/orders/publisher (Admin only)
router.get('/publisher', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT po.order_id, po.isbn, b.title, p.name AS publisher_name,
              po.quantity, po.order_date, po.status, po.confirmed_at,
              b.stock_quantity, b.threshold
       FROM Publisher_Orders po
       JOIN Books b ON po.isbn = b.isbn
       JOIN Publishers p ON b.publisher_id = p.publisher_id
       ORDER BY FIELD(po.status, 'Pending', 'Confirmed'), po.order_date DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load publisher orders.' });
  }
});

// PATCH /api/orders/publisher/:orderId/confirm (Admin only - Part 1, II.4)
// Changing status to 'Confirmed' fires trg_publisher_orders_after_update_confirm
// which automatically adds po.quantity to Books.stock_quantity.
router.patch('/publisher/:orderId/confirm', authenticateToken, requireAdmin, async (req, res) => {
  const { orderId } = req.params;
  try {
    const [existing] = await pool.query('SELECT status FROM Publisher_Orders WHERE order_id = ?', [orderId]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Publisher order not found.' });
    }
    if (existing[0].status === 'Confirmed') {
      return res.status(400).json({ error: 'Order is already confirmed.' });
    }

    await pool.query(
      `UPDATE Publisher_Orders
       SET status = 'Confirmed', confirmed_at = NOW()
       WHERE order_id = ? AND status = 'Pending'`,
      [orderId]
    );

    res.json({ message: 'Publisher order confirmed and stock updated via database trigger.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to confirm order.', details: err.message });
  }
});

module.exports = router;
