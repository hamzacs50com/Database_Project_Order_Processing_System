import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { Icon, CATEGORY_META } from '../components/Icons';
import BookCard from '../components/BookCard';

const CATEGORIES = ['All', 'Science', 'Art', 'Religion', 'History', 'Geography'];

export default function CatalogPage({ onCartUpdated, notify }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [quickBook, setQuickBook] = useState(null);
  const [quantities, setQuantities] = useState({});
  const [filters, setFilters] = useState({
    title: '',
    isbn: '',
    category: 'All',
    author: '',
    publisher: ''
  });

  const fetchBooks = async (active = filters) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (active.title.trim()) params.append('title', active.title.trim());
    if (active.isbn.trim()) params.append('isbn', active.isbn.trim());
    if (active.author.trim()) params.append('author', active.author.trim());
    if (active.publisher.trim()) params.append('publisher', active.publisher.trim());
    if (active.category && active.category !== 'All') params.append('category', active.category);

    try {
      const data = await apiRequest(`/books?${params.toString()}`);
      setBooks(data);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const handleCategoryClick = (cat) => {
    const next = { ...filters, category: cat };
    setFilters(next);
    fetchBooks(next);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchBooks(filters);
  };

  const resetFilters = () => {
    const cleared = { title: '', isbn: '', category: 'All', author: '', publisher: '' };
    setFilters(cleared);
    fetchBooks(cleared);
  };

  const getQty = (isbn) => quantities[isbn] || 1;
  const setQty = (isbn, next, max) => {
    const clamped = Math.max(1, Math.min(max || 1, next));
    setQuantities((prev) => ({ ...prev, [isbn]: clamped }));
  };

  const addToCart = async (book) => {
    const qty = getQty(book.isbn);
    try {
      await apiRequest('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ isbn: book.isbn, quantity: qty })
      });
      notify(`Added ${qty} × "${book.title}" to cart`);
      setQuantities((prev) => ({ ...prev, [book.isbn]: 1 }));
      onCartUpdated();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const totalUnits = books.reduce((s, b) => s + b.stock_quantity, 0);

  return (
    <div>
      {/* Editorial Hero Banner */}
      <section className="catalog-hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="catalog-hero-eyebrow">
            <Icon name="sparkles" size={12} />
            Fall 2026 Collection
          </div>
          <h1>Discover Your Next Great Read</h1>
          <p>
            Search across ISBN, title, author, publisher, or category with real-time stock visibility straight from MySQL.
          </p>
        </div>

        <div className="hero-stats">
          <div className="hero-stat">
            <div className="hero-stat-num">{books.length}</div>
            <div className="hero-stat-label">Titles</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{totalUnits}</div>
            <div className="hero-stat-label">In Stock</div>
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <div className="card card-glass">
        <form onSubmit={handleSearch}>
          <div className="search-bar-row">
            <div className="input-with-icon search-main">
              <span className="input-icon"><Icon name="search" size={16} /></span>
              <input
                value={filters.title}
                onChange={(e) => setFilters({ ...filters, title: e.target.value })}
                placeholder="Search by book title..."
              />
            </div>
            <button className="btn" type="submit">
              <Icon name="search" size={15} />
              Search
            </button>
            <button
              type="button"
              className={`btn ${showAdvanced ? 'btn-secondary' : 'btn-ghost'}`}
              onClick={() => setShowAdvanced((s) => !s)}
            >
              <Icon name="sliders" size={15} />
              Filters
            </button>
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Reset
            </button>
            <div className="view-toggle" role="group" aria-label="View mode">
              <button
                type="button"
                className={viewMode === 'grid' ? 'active' : ''}
                onClick={() => setViewMode('grid')}
                title="Card Grid View"
              >
                <Icon name="grid" size={16} />
              </button>
              <button
                type="button"
                className={viewMode === 'table' ? 'active' : ''}
                onClick={() => setViewMode('table')}
                title="Table View"
              >
                <Icon name="list" size={16} />
              </button>
            </div>
          </div>

          <div className="pill-row">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pill-btn ${filters.category === cat ? 'active' : ''}`}
                onClick={() => handleCategoryClick(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {showAdvanced && (
            <div className="adv-filters form-grid">
              <div>
                <label>ISBN</label>
                <input
                  value={filters.isbn}
                  onChange={(e) => setFilters({ ...filters, isbn: e.target.value })}
                  placeholder="e.g. 978-0-262"
                />
              </div>
              <div>
                <label>Author</label>
                <input
                  value={filters.author}
                  onChange={(e) => setFilters({ ...filters, author: e.target.value })}
                  placeholder="Author name"
                />
              </div>
              <div>
                <label>Publisher</label>
                <input
                  value={filters.publisher}
                  onChange={(e) => setFilters({ ...filters, publisher: e.target.value })}
                  placeholder="Publisher name"
                />
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Loading Skeletons / Empty State / Results */}
      {loading ? (
        <div className="book-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton skeleton-card" />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="card empty-state">
          <Icon name="book" size={38} />
          <h3>No matching books found</h3>
          <p>Try clearing your filters or searching with another keyword.</p>
          <button className="btn btn-secondary" onClick={resetFilters}>Show all books</button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="book-grid">
          {books.map((b, i) => (
            <BookCard
              key={b.isbn}
              book={b}
              index={i}
              qty={getQty(b.isbn)}
              onQtyChange={(next) => setQty(b.isbn, next, b.stock_quantity)}
              onAddToCart={addToCart}
              onQuickView={setQuickBook}
            />
          ))}
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Book</th>
                <th>Author(s)</th>
                <th>Publisher</th>
                <th>Category</th>
                <th>Year</th>
                <th>Price</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {books.map((b) => (
                <tr key={b.isbn}>
                  <td>
                    <button type="button" className="book-title-btn" onClick={() => setQuickBook(b)}>
                      {b.title}
                    </button>
                    <div><code>{b.isbn}</code></div>
                  </td>
                  <td>{b.authors || '—'}</td>
                  <td>{b.publisher_name}</td>
                  <td><span className="badge badge-indigo">{b.category}</span></td>
                  <td>{b.publication_year}</td>
                  <td><strong>${Number(b.selling_price).toFixed(2)}</strong></td>
                  <td>
                    {b.stock_quantity <= 0 ? (
                      <span className="badge badge-red">Out of stock</span>
                    ) : b.stock_quantity < b.threshold ? (
                      <span className="badge badge-amber">Low: {b.stock_quantity}</span>
                    ) : (
                      <span className="badge badge-green">{b.stock_quantity} in stock</span>
                    )}
                  </td>
                  <td>
                    <button className="btn btn-sm" disabled={b.stock_quantity <= 0} onClick={() => addToCart(b)}>
                      <Icon name="plus" size={14} />
                      Add
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Book Quick-View Modal */}
      {quickBook && (() => {
        const meta = CATEGORY_META[quickBook.category] || CATEGORY_META.Science;
        const pct = Math.min(100, Math.round((quickBook.stock_quantity / Math.max(quickBook.threshold * 2, 10)) * 100));
        const meterColor = quickBook.stock_quantity <= 0
          ? '#ef4444'
          : quickBook.stock_quantity < quickBook.threshold
            ? '#f59e0b'
            : '#10b981';

        return (
          <div className="modal-backdrop" onClick={() => setQuickBook(null)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <span className="badge badge-indigo">{quickBook.category} • {quickBook.publication_year}</span>
                <button className="btn btn-ghost btn-sm" onClick={() => setQuickBook(null)}>
                  <Icon name="x" size={18} />
                </button>
              </div>

              <div className="quickview-grid">
                <div className="quickview-cover" style={{ background: meta.bg }}>
                  <div className="book-spine" style={{ background: meta.spine }} />
                  <div style={{ position: 'relative', zIndex: 2, paddingLeft: '0.5rem' }}>
                    <span className="book-cover-tag">{quickBook.category}</span>
                  </div>
                  <div className="serif" style={{ position: 'relative', zIndex: 2, paddingLeft: '0.5rem', fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.25 }}>
                    {quickBook.title}
                  </div>
                  <div style={{ position: 'relative', zIndex: 2, paddingLeft: '0.5rem', fontSize: '0.75rem', opacity: 0.85, fontFamily: 'monospace' }}>
                    {quickBook.isbn}
                  </div>
                </div>

                <div>
                  <h2 className="serif" style={{ fontSize: '1.55rem', marginBottom: '0.35rem' }}>
                    {quickBook.title}
                  </h2>
                  <p style={{ margin: '0 0 1rem', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                    by <strong>{quickBook.authors || 'Unknown Author'}</strong>
                  </p>

                  <div style={{ fontSize: '1.65rem', fontWeight: 800, marginBottom: '1rem' }}>
                    ${Number(quickBook.selling_price).toFixed(2)}
                  </div>

                  <div className="stock-meter-wrap" style={{ marginBottom: '1.1rem' }}>
                    <div className="stock-meter-label">
                      <span>Availability</span>
                      <span>{quickBook.stock_quantity} copies (min {quickBook.threshold})</span>
                    </div>
                    <div className="stock-meter-track">
                      <div className="stock-meter-fill" style={{ width: `${pct}%`, background: meterColor }} />
                    </div>
                  </div>

                  <div style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)', borderRadius: 12, padding: '0.85rem 1rem', marginBottom: '1.15rem' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted)', marginBottom: '0.45rem' }}>
                      Publisher Details
                    </div>
                    <div className="detail-row">
                      <Icon name="book" size={14} />
                      <strong>{quickBook.publisher_name}</strong>
                    </div>
                    {quickBook.publisher_address && (
                      <div className="detail-row">
                        <Icon name="mapPin" size={14} />
                        <span>{quickBook.publisher_address}</span>
                      </div>
                    )}
                    {quickBook.publisher_phone && (
                      <div className="detail-row" style={{ marginBottom: 0 }}>
                        <Icon name="phone" size={14} />
                        <span>{quickBook.publisher_phone}</span>
                      </div>
                    )}
                  </div>

                  <div className="qty-row">
                    <div className="qty-stepper">
                      <button
                        type="button"
                        disabled={quickBook.stock_quantity <= 0 || getQty(quickBook.isbn) <= 1}
                        onClick={() => setQty(quickBook.isbn, getQty(quickBook.isbn) - 1, quickBook.stock_quantity)}
                      >
                        <Icon name="minus" size={13} />
                      </button>
                      <span>{getQty(quickBook.isbn)}</span>
                      <button
                        type="button"
                        disabled={quickBook.stock_quantity <= 0 || getQty(quickBook.isbn) >= quickBook.stock_quantity}
                        onClick={() => setQty(quickBook.isbn, getQty(quickBook.isbn) + 1, quickBook.stock_quantity)}
                      >
                        <Icon name="plus" size={13} />
                      </button>
                    </div>
                    <button
                      className="btn btn-add"
                      disabled={quickBook.stock_quantity <= 0}
                      onClick={() => {
                        addToCart(quickBook);
                        setQuickBook(null);
                      }}
                    >
                      <Icon name="cart" size={15} />
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
