const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { authenticateToken, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// Helper for seed compatibility: if a hash starts with $2, use bcrypt;
// otherwise allow SHA2-256 hex for SQL-seeded demo accounts, upgrading on login.
const crypto = require('crypto');

async function verifyPassword(plain, storedHash) {
  if (storedHash.startsWith('$2')) {
    return bcrypt.compare(plain, storedHash);
  }
  const sha = crypto.createHash('sha256').update(plain).digest('hex');
  return sha === storedHash;
}

// POST /api/auth/signup (Customer registration)
router.post('/signup', async (req, res) => {
  const {
    username,
    password,
    first_name,
    last_name,
    email,
    phone_number,
    shipping_address
  } = req.body;

  if (!username || !password || !first_name || !last_name || !email || !phone_number || !shipping_address) {
    return res.status(400).json({ error: 'All registration fields are required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await conn.query(
      `INSERT INTO Users (username, password_hash, role, first_name, last_name, email, phone_number, shipping_address)
       VALUES (?, ?, 'Customer', ?, ?, ?, ?, ?)`,
      [username.trim(), passwordHash, first_name.trim(), last_name.trim(), email.trim(), phone_number.trim(), shipping_address.trim()]
    );

    const userId = result.insertId;
    await conn.query('INSERT INTO Shopping_Carts (user_id) VALUES (?)', [userId]);
    await conn.commit();

    const user = {
      user_id: userId,
      username: username.trim(),
      role: 'Customer',
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      email: email.trim(),
      phone_number: phone_number.trim(),
      shipping_address: shipping_address.trim()
    };

    const token = jwt.sign({ user_id: user.user_id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '12h' });
    res.status(201).json({ token, user });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Username or email already exists.' });
    }
    res.status(500).json({ error: 'Registration failed.', details: err.message });
  } finally {
    conn.release();
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM Users WHERE username = ?', [username.trim()]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const userRow = rows[0];
    const valid = await verifyPassword(password, userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    // Ensure Shopping_Carts exists
    await pool.query('INSERT IGNORE INTO Shopping_Carts (user_id) VALUES (?)', [userRow.user_id]);

    const token = jwt.sign(
      { user_id: userRow.user_id, username: userRow.username, role: userRow.role },
      JWT_SECRET,
      { expiresIn: '12h' }
    );

    const { password_hash, ...user } = userRow;
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: 'Login failed.', details: err.message });
  }
});

// POST /api/auth/logout - Clears all items in the user's current shopping cart (Part 2, #6)
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    await pool.query(
      `DELETE ci FROM Cart_Items ci
       JOIN Shopping_Carts sc ON ci.cart_id = sc.cart_id
       WHERE sc.user_id = ?`,
      [req.user.user_id]
    );
    res.json({ message: 'Logged out and shopping cart cleared.' });
  } catch (err) {
    res.status(500).json({ error: 'Logout cleanup failed.', details: err.message });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT user_id, username, role, first_name, last_name, email, phone_number, shipping_address, created_at FROM Users WHERE user_id = ?',
      [req.user.user_id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load profile.' });
  }
});

// PUT /api/auth/me - Edit personal information including password (Part 2, #1)
router.put('/me', authenticateToken, async (req, res) => {
  const { first_name, last_name, email, phone_number, shipping_address, password } = req.body;
  if (!first_name || !last_name || !email || !phone_number || !shipping_address) {
    return res.status(400).json({ error: 'All profile fields are required.' });
  }

  try {
    if (password && password.trim().length > 0) {
      if (password.length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters.' });
      }
      const newHash = await bcrypt.hash(password, 10);
      await pool.query(
        `UPDATE Users SET first_name = ?, last_name = ?, email = ?, phone_number = ?, shipping_address = ?, password_hash = ?
         WHERE user_id = ?`,
        [first_name.trim(), last_name.trim(), email.trim(), phone_number.trim(), shipping_address.trim(), newHash, req.user.user_id]
      );
    } else {
      await pool.query(
        `UPDATE Users SET first_name = ?, last_name = ?, email = ?, phone_number = ?, shipping_address = ?
         WHERE user_id = ?`,
        [first_name.trim(), last_name.trim(), email.trim(), phone_number.trim(), shipping_address.trim(), req.user.user_id]
      );
    }

    const [rows] = await pool.query(
      'SELECT user_id, username, role, first_name, last_name, email, phone_number, shipping_address FROM Users WHERE user_id = ?',
      [req.user.user_id]
    );
    res.json({ message: 'Profile updated successfully.', user: rows[0] });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email is already in use by another account.' });
    }
    res.status(500).json({ error: 'Failed to update profile.', details: err.message });
  }
});

module.exports = router;
