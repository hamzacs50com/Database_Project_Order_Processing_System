const express = require('express');
const pool = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const VALID_CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];

// GET /api/books - Search by ISBN, title, category, author, or publisher (Part 1 II.5 & Part 2 #2)
router.get('/', async (req, res) => {
  const { isbn, title, category, author, publisher } = req.query;

  let sql = `
    SELECT
      b.isbn,
      b.title,
      b.publication_year,
      b.selling_price,
      b.category,
      b.stock_quantity,
      b.threshold,
      b.publisher_id,
      p.name AS publisher_name,
      p.address AS publisher_address,
      p.phone_number AS publisher_phone,
      GROUP_CONCAT(DISTINCT a.name ORDER BY a.name SEPARATOR ', ') AS authors,
      CASE WHEN b.stock_quantity > 0 THEN TRUE ELSE FALSE END AS is_available
    FROM Books b
    JOIN Publishers p ON b.publisher_id = p.publisher_id
    LEFT JOIN Book_Authors ba ON b.isbn = ba.isbn
    LEFT JOIN Authors a ON ba.author_id = a.author_id
    WHERE 1=1
  `;
  const params = [];

  if (isbn) {
    sql += ' AND b.isbn LIKE ?';
    params.push(`%${isbn.trim()}%`);
  }
  if (title) {
    sql += ' AND b.title LIKE ?';
    params.push(`%${title.trim()}%`);
  }
  if (category) {
    sql += ' AND b.category = ?';
    params.push(category.trim());
  }
  if (publisher) {
    sql += ' AND p.name LIKE ?';
    params.push(`%${publisher.trim()}%`);
  }
  if (author) {
    sql += ` AND b.isbn IN (
      SELECT ba2.isbn FROM Book_Authors ba2
      JOIN Authors a2 ON ba2.author_id = a2.author_id
      WHERE a2.name LIKE ?
    )`;
    params.push(`%${author.trim()}%`);
  }

  sql += `
    GROUP BY b.isbn, b.title, b.publication_year, b.selling_price, b.category,
             b.stock_quantity, b.threshold, b.publisher_id, p.name, p.address, p.phone_number
    ORDER BY b.title ASC
  `;

  try {
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to search books.', details: err.message });
  }
});

// GET /api/books/publishers
router.get('/publishers', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM Publishers ORDER BY name ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load publishers.' });
  }
});

// POST /api/books/publishers (Admin only)
router.post('/publishers', authenticateToken, requireAdmin, async (req, res) => {
  const { name, address, phone_number } = req.body;
  if (!name || !address || !phone_number) {
    return res.status(400).json({ error: 'Publisher name, address, and phone number are required.' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO Publishers (name, address, phone_number) VALUES (?, ?, ?)',
      [name.trim(), address.trim(), phone_number.trim()]
    );
    res.status(201).json({ publisher_id: result.insertId, name, address, phone_number });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Publisher already exists.' });
    }
    res.status(500).json({ error: 'Failed to create publisher.', details: err.message });
  }
});

// POST /api/books (Admin only - Part 1 II.1)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  const {
    isbn,
    title,
    authors,
    publisher_id,
    publication_year,
    selling_price,
    category,
    stock_quantity,
    threshold
  } = req.body;

  if (!isbn || !title || !authors || !publisher_id || !publication_year || !selling_price || !category || stock_quantity === undefined || threshold === undefined) {
    return res.status(400).json({ error: 'All book fields including threshold and authors are required.' });
  }
  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: `Category must be one of: ${VALID_CATEGORIES.join(', ')}` });
  }
  if (Number(selling_price) <= 0 || Number(stock_quantity) < 0 || Number(threshold) < 0) {
    return res.status(400).json({ error: 'Price must be > 0, and stock/threshold must be >= 0.' });
  }

  const authorList = (Array.isArray(authors) ? authors : String(authors).split(','))
    .map(a => a.trim())
    .filter(Boolean);

  if (authorList.length === 0) {
    return res.status(400).json({ error: 'At least one author is required.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      `INSERT INTO Books (isbn, title, publisher_id, publication_year, selling_price, category, stock_quantity, threshold)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [isbn.trim(), title.trim(), Number(publisher_id), Number(publication_year), Number(selling_price), category, Number(stock_quantity), Number(threshold)]
    );

    for (const authorName of authorList) {
      await conn.query('INSERT IGNORE INTO Authors (name) VALUES (?)', [authorName]);
      const [aRows] = await conn.query('SELECT author_id FROM Authors WHERE name = ?', [authorName]);
      await conn.query('INSERT INTO Book_Authors (isbn, author_id) VALUES (?, ?)', [isbn.trim(), aRows[0].author_id]);
    }

    await conn.commit();
    res.status(201).json({ message: 'Book added successfully.', isbn: isbn.trim() });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A book with this ISBN already exists.' });
    }
    res.status(400).json({ error: err.sqlMessage || 'Failed to add book.' });
  } finally {
    conn.release();
  }
});

// PUT /api/books/:isbn (Admin only - Part 1 II.2 & II.3 triggers)
router.put('/:isbn', authenticateToken, requireAdmin, async (req, res) => {
  const { isbn } = req.params;
  const {
    title,
    authors,
    publisher_id,
    publication_year,
    selling_price,
    category,
    stock_quantity,
    threshold
  } = req.body;

  if (category && !VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: `Category must be one of: ${VALID_CATEGORIES.join(', ')}` });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query('SELECT * FROM Books WHERE isbn = ?', [isbn]);
    if (existing.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Book not found.' });
    }

    const current = existing[0];
    const nextTitle = title !== undefined ? title.trim() : current.title;
    const nextPubId = publisher_id !== undefined ? Number(publisher_id) : current.publisher_id;
    const nextYear = publication_year !== undefined ? Number(publication_year) : current.publication_year;
    const nextPrice = selling_price !== undefined ? Number(selling_price) : current.selling_price;
    const nextCat = category !== undefined ? category : current.category;
    const nextStock = stock_quantity !== undefined ? Number(stock_quantity) : current.stock_quantity;
    const nextThresh = threshold !== undefined ? Number(threshold) : current.threshold;

    // Fires BEFORE UPDATE (negative stock check) and AFTER UPDATE (auto-reorder if dropping below threshold)
    await conn.query(
      `UPDATE Books
       SET title = ?, publisher_id = ?, publication_year = ?, selling_price = ?, category = ?, stock_quantity = ?, threshold = ?
       WHERE isbn = ?`,
      [nextTitle, nextPubId, nextYear, nextPrice, nextCat, nextStock, nextThresh, isbn]
    );

    if (authors !== undefined) {
      const authorList = (Array.isArray(authors) ? authors : String(authors).split(','))
        .map(a => a.trim())
        .filter(Boolean);
      if (authorList.length === 0) {
        await conn.rollback();
        return res.status(400).json({ error: 'At least one author is required.' });
      }
      await conn.query('DELETE FROM Book_Authors WHERE isbn = ?', [isbn]);
      for (const authorName of authorList) {
        await conn.query('INSERT IGNORE INTO Authors (name) VALUES (?)', [authorName]);
        const [aRows] = await conn.query('SELECT author_id FROM Authors WHERE name = ?', [authorName]);
        await conn.query('INSERT INTO Book_Authors (isbn, author_id) VALUES (?, ?)', [isbn, aRows[0].author_id]);
      }
    }

    await conn.commit();
    res.json({ message: 'Book updated successfully.' });
  } catch (err) {
    await conn.rollback();
    if (err.sqlState === '45000' || err.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
      return res.status(400).json({ error: err.sqlMessage || 'Database integrity constraint violated.' });
    }
    res.status(500).json({ error: err.sqlMessage || 'Failed to update book.' });
  } finally {
    conn.release();
  }
});

module.exports = router;
