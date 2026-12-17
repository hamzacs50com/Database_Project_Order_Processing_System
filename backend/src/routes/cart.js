const express = require('express');
const pool = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Luhn check + 16-digit credit card validation
function isValidCreditCard(cardNumber) {
  const digits = String(cardNumber || '').replace(/[\s-]/g, '');
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = parseInt(digits[i], 10);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function isValidExpiry(expiry) {
  const match = String(expiry || '').trim().match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  if (!match) return false;
  const month = parseInt(match[1], 10);
  const year = 2000 + parseInt(match[2], 10);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

// GET /api/cart - View items, individual prices, and total price (Part 2, #3)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [items] = await pool.query(
      `SELECT ci.isbn, b.title, b.selling_price, ci.quantity,
              (b.selling_price * ci.quantity) AS line_total,
              b.stock_quantity
       FROM Shopping_Carts sc
       JOIN Cart_Items ci ON sc.cart_id = ci.cart_id
       JOIN Books b ON ci.isbn = b.isbn
       WHERE sc.user_id = ?
       ORDER BY b.title ASC`,
      [req.user.user_id]
    );
    const total_price = items.reduce((sum, item) => sum + Number(item.line_total), 0);
    res.json({ items, total_price: Number(total_price.toFixed(2)) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load shopping cart.' });
  }
});

// POST /api/cart/items - Add book to shopping cart
router.post('/items', authenticateToken, async (req, res) => {
  const { isbn, quantity = 1 } = req.body;
  const qty = Number(quantity);
  if (!isbn || !Number.isInteger(qty) || qty <= 0) {
    return res.status(400).json({ error: 'Valid ISBN and positive integer quantity are required.' });
  }

  try {
    const [books] = await pool.query('SELECT stock_quantity FROM Books WHERE isbn = ?', [isbn]);
    if (books.length === 0) return res.status(404).json({ error: 'Book not found.' });

    await pool.query('INSERT IGNORE INTO Shopping_Carts (user_id) VALUES (?)', [req.user.user_id]);
    const [carts] = await pool.query('SELECT cart_id FROM Shopping_Carts WHERE user_id = ?', [req.user.user_id]);
    const cartId = carts[0].cart_id;

    const [existing] = await pool.query(
      'SELECT quantity FROM Cart_Items WHERE cart_id = ? AND isbn = ?',
      [cartId, isbn]
    );
    const newQty = (existing.length > 0 ? existing[0].quantity : 0) + qty;
    if (newQty > books[0].stock_quantity) {
      return res.status(400).json({ error: `Only ${books[0].stock_quantity} copies available in stock.` });
    }

    await pool.query(
      `INSERT INTO Cart_Items (cart_id, isbn, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
      [cartId, isbn, qty]
    );

    res.status(201).json({ message: 'Added to cart.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add item to cart.' });
  }
});

// DELETE /api/cart/items/:isbn - Remove item from cart
router.delete('/items/:isbn', authenticateToken, async (req, res) => {
  try {
    await pool.query(
      `DELETE ci FROM Cart_Items ci
       JOIN Shopping_Carts sc ON ci.cart_id = sc.cart_id
       WHERE sc.user_id = ? AND ci.isbn = ?`,
      [req.user.user_id, req.params.isbn]
    );
    res.json({ message: 'Item removed from cart.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove item from cart.' });
  }
});

// POST /api/cart/checkout - Validate credit card, deduct stock, create order (Part 2, #4)
router.post('/checkout', authenticateToken, async (req, res) => {
  const { card_number, card_expiry } = req.body;

  if (!isValidCreditCard(card_number)) {
    return res.status(400).json({ error: 'Invalid credit card number.' });
  }
  if (!isValidExpiry(card_expiry)) {
    return res.status(400).json({ error: 'Invalid or expired card expiry date (expected MM/YY).' });
  }

  const cleanCard = String(card_number).replace(/[\s-]/g, '');
  const cardLast4 = cleanCard.slice(-4);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [carts] = await conn.query('SELECT cart_id FROM Shopping_Carts WHERE user_id = ?', [req.user.user_id]);
    if (carts.length === 0) {
      await conn.rollback();
      return res.status(400).json({ error: 'Shopping cart is empty.' });
    }
    const cartId = carts[0].cart_id;

    const [cartItems] = await conn.query('SELECT isbn, quantity FROM Cart_Items WHERE cart_id = ?', [cartId]);
    if (cartItems.length === 0) {
      await conn.rollback();
      return res.status(400).json({ error: 'Shopping cart is empty.' });
    }

    let totalPrice = 0;
    const orderLines = [];

    for (const item of cartItems) {
      const [bookRows] = await conn.query(
        'SELECT isbn, title, selling_price, stock_quantity FROM Books WHERE isbn = ? FOR UPDATE',
        [item.isbn]
      );
      if (bookRows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ error: `Book ${item.isbn} no longer exists.` });
      }
      const book = bookRows[0];
      if (book.stock_quantity < item.quantity) {
        await conn.rollback();
        return res.status(400).json({ error: `Insufficient stock for "${book.title}". Available: ${book.stock_quantity}.` });
      }

      // Deduct stock (fires BEFORE UPDATE & AFTER UPDATE auto-reorder triggers)
      await conn.query(
        'UPDATE Books SET stock_quantity = stock_quantity - ? WHERE isbn = ?',
        [item.quantity, item.isbn]
      );

      totalPrice += Number(book.selling_price) * item.quantity;
      orderLines.push({ isbn: item.isbn, quantity: item.quantity, unit_price: book.selling_price });
    }

    const [orderRes] = await conn.query(
      `INSERT INTO Customer_Orders (user_id, order_date, total_price, card_last4, card_expiry)
       VALUES (?, NOW(), ?, ?, ?)`,
      [req.user.user_id, totalPrice.toFixed(2), cardLast4, card_expiry.trim()]
    );
    const orderId = orderRes.insertId;

    for (const line of orderLines) {
      await conn.query(
        'INSERT INTO Customer_Order_Items (order_id, isbn, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [orderId, line.isbn, line.quantity, line.unit_price]
      );
    }

    await conn.query('DELETE FROM Cart_Items WHERE cart_id = ?', [cartId]);
    await conn.commit();

    res.status(201).json({
      message: 'Checkout completed successfully.',
      order_id: orderId,
      total_price: Number(totalPrice.toFixed(2))
    });
  } catch (err) {
    await conn.rollback();
    if (err.sqlState === '45000') {
      return res.status(400).json({ error: err.sqlMessage });
    }
    res.status(500).json({ error: 'Checkout failed.', details: err.message });
  } finally {
    conn.release();
  }
});

module.exports = router;
