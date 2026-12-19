import { useI18n } from '../i18n';
import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { Icon } from '../components/Icons';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];

export default function AdminBooksPage({ notify }) {
  const { t } = useI18n();
  const [books, setBooks] = useState([]);
  const [publishers, setPublishers] = useState([]);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [editForm, setEditForm] = useState({});

  const [newBook, setNewBook] = useState({
    isbn: '',
    title: '',
    authors: '',
    publisher_id: '',
    publication_year: 2026,
    selling_price: '',
    category: 'Science',
    stock_quantity: 10,
    threshold: 5
  });

  const loadData = async () => {
    try {
      const [bData, pData] = await Promise.all([
        apiRequest('/books'),
        apiRequest('/books/publishers')
      ]);
      setBooks(bData);
      setPublishers(pData);
      if (pData.length > 0 && !newBook.publisher_id) {
        setNewBook((prev) => ({ ...prev, publisher_id: pData[0].publisher_id }));
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddBook = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/books', {
        method: 'POST',
        body: JSON.stringify(newBook)
      });
      notify(`Added "${newBook.title}" to inventory`);
      setNewBook({
        isbn: '',
        title: '',
        authors: '',
        publisher_id: publishers[0]?.publisher_id || '',
        publication_year: 2026,
        selling_price: '',
        category: 'Science',
        stock_quantity: 10,
        threshold: 5
      });
      setShowAdd(false);
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const openEdit = (book) => {
    setEditingBook(book);
    setEditForm({
      title: book.title,
      authors: book.authors || '',
      publisher_id: book.publisher_id,
      publication_year: book.publication_year,
      selling_price: book.selling_price,
      category: book.category,
      stock_quantity: book.stock_quantity,
      threshold: book.threshold
    });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/books/${encodeURIComponent(editingBook.isbn)}`, {
        method: 'PUT',
        body: JSON.stringify(editForm)
      });
      const triggered = Number(editingBook.stock_quantity) >= Number(editingBook.threshold)
        && Number(editForm.stock_quantity) < Number(editForm.threshold);
      notify(
        triggered
          ? `Updated! MySQL trigger placed a +20 unit replenishment order.`
          : `Updated "${editForm.title}" successfully.`
      );
      setEditingBook(null);
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const filtered = books.filter((b) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      b.title.toLowerCase().includes(q) ||
      b.isbn.toLowerCase().includes(q) ||
      (b.authors || '').toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q)
    );
  });

  const lowStockCount = books.filter((b) => b.stock_quantity < b.threshold).length;
  const willTriggerAutoReorder = editingBook
    && Number(editForm.stock_quantity) >= 0
    && Number(editingBook.stock_quantity) >= Number(editingBook.threshold)
    && Number(editForm.stock_quantity) < Number(editForm.threshold);

  const willBlockNegative = editingBook && Number(editForm.stock_quantity) < 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{t('Inventory Management')}</h2>
          <p className="page-subtitle">{t('Add new books and monitor stock against their minimum thresholds.')}</p>
        </div>
        <button className="btn" onClick={() => setShowAdd((s) => !s)}>
          <Icon name={showAdd ? 'x' : 'plus'} size={16} />
          {showAdd ? 'Close Form' : 'Add New Book'}
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card stagger-in" style={{ animationDelay: '0ms' }}>
          <div className="kpi-label">{t('Total Titles')}</div>
          <div className="kpi-value">{books.length}</div>
        </div>
        <div className="kpi-card stagger-in" style={{ animationDelay: '50ms' }}>
          <div className="kpi-label">{t('Total Units in Stock')}</div>
          <div className="kpi-value">{books.reduce((s, b) => s + b.stock_quantity, 0)}</div>
        </div>
        <div className="kpi-card stagger-in" style={{ animationDelay: '100ms' }}>
          <div className="kpi-label">{t('Below Threshold')}</div>
          <div className="kpi-value" style={{ color: lowStockCount > 0 ? 'var(--warning)' : 'var(--success)' }}>
            {lowStockCount}
          </div>
        </div>
        <div className="kpi-card stagger-in" style={{ animationDelay: '150ms' }}>
          <div className="kpi-label">{t('Publishers')}</div>
          <div className="kpi-value">{publishers.length}</div>
        </div>
      </div>

      {showAdd && (
        <div className="card page-transition">
          <h3 style={{ marginBottom: '1rem' }}>{t('Add New Book')}</h3>
          <form onSubmit={handleAddBook} className="form-grid">
            <div>
              <label>{t('ISBN')}</label>
              <input value={newBook.isbn} onChange={(e) => setNewBook({ ...newBook, isbn: e.target.value })} placeholder="978-..." required />
            </div>
            <div>
              <label>{t('Title')}</label>
              <input value={newBook.title} onChange={(e) => setNewBook({ ...newBook, title: e.target.value })} required />
            </div>
            <div>
              <label>{t('Author(s) (comma-separated)')}</label>
              <input value={newBook.authors} onChange={(e) => setNewBook({ ...newBook, authors: e.target.value })} required />
            </div>
            <div>
              <label>{t('Publisher')}</label>
              <select value={newBook.publisher_id} onChange={(e) => setNewBook({ ...newBook, publisher_id: e.target.value })} required>
                {publishers.map((p) => (
                  <option key={p.publisher_id} value={p.publisher_id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label>{t('Category')}</label>
              <select value={newBook.category} onChange={(e) => setNewBook({ ...newBook, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label>{t('Publication Year')}</label>
              <input type="number" value={newBook.publication_year} onChange={(e) => setNewBook({ ...newBook, publication_year: e.target.value })} required />
            </div>
            <div>
              <label>{t('Selling Price ($)')}</label>
              <input type="number" step="0.01" value={newBook.selling_price} onChange={(e) => setNewBook({ ...newBook, selling_price: e.target.value })} required />
            </div>
            <div>
              <label>{t('Initial Stock')}</label>
              <input type="number" value={newBook.stock_quantity} onChange={(e) => setNewBook({ ...newBook, stock_quantity: e.target.value })} required />
            </div>
            <div>
              <label>{t('Min Threshold')}</label>
              <input type="number" value={newBook.threshold} onChange={(e) => setNewBook({ ...newBook, threshold: e.target.value })} required />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button className="btn btn-success btn-block" type="submit">
                <Icon name="plus" size={15} />
                {t('Save Book')}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0 }}>Inventory ({filtered.length})</h3>
          <div className="input-with-icon" style={{ minWidth: 260 }}>
            <span className="input-icon"><Icon name="search" size={15} /></span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('Filter by title, ISBN, author...')} />
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('Book')}</th>
                <th>{t('Category')}</th>
                <th>{t('Publisher')}</th>
                <th>{t('Price')}</th>
                <th>{t('Stock vs Threshold')}</th>
                <th>{t('Action')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => {
                const maxScale = Math.max(b.threshold * 2.5, b.stock_quantity, 10);
                const pct = Math.min(100, Math.round((b.stock_quantity / maxScale) * 100));
                const color = b.stock_quantity <= 0
                  ? '#ef4444'
                  : b.stock_quantity < b.threshold
                    ? '#f59e0b'
                    : '#10b981';

                return (
                  <tr key={b.isbn}>
                    <td>
                      <strong>{b.title}</strong>
                      <div><code>{b.isbn}</code></div>
                    </td>
                    <td><span className="badge badge-indigo">{b.category}</span></td>
                    <td>{b.publisher_name}</td>
                    <td><strong>${Number(b.selling_price).toFixed(2)}</strong></td>
                    <td>
                      <div className="stock-meter-wrap">
                        <div className="stock-meter-label">
                          <span>{b.stock_quantity} units</span>
                          <span style={{ color: 'var(--muted)' }}>min {b.threshold}</span>
                        </div>
                        <div className="stock-meter-track">
                          <div className="stock-meter-fill" style={{ width: `${pct}%`, background: color }} />
                        </div>
                      </div>
                    </td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(b)}>
                        <Icon name="edit" size={14} />
                        {t('Edit')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editingBook && (
        <div className="modal-backdrop" onClick={() => setEditingBook(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="serif" style={{ margin: 0, fontSize: '1.4rem' }}>{t('Edit Book')}</h3>
                <code>{editingBook.isbn}</code>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingBook(null)}>
                <Icon name="x" size={18} />
              </button>
            </div>

            <form onSubmit={saveEdit} className="form-stack">
              <div>
                <label>{t('Title')}</label>
                <input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} required />
              </div>
              <div>
                <label>{t('Author(s) (comma-separated)')}</label>
                <input value={editForm.authors} onChange={(e) => setEditForm({ ...editForm, authors: e.target.value })} required />
              </div>
              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div>
                  <label>{t('Category')}</label>
                  <select value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label>{t('Selling Price ($)')}</label>
                  <input type="number" step="0.01" value={editForm.selling_price} onChange={(e) => setEditForm({ ...editForm, selling_price: e.target.value })} required />
                </div>
                <div>
                  <label>{t('Stock Quantity')}</label>
                  <input type="number" value={editForm.stock_quantity} onChange={(e) => setEditForm({ ...editForm, stock_quantity: e.target.value })} required />
                </div>
                <div>
                  <label>{t('Minimum Threshold')}</label>
                  <input type="number" value={editForm.threshold} onChange={(e) => setEditForm({ ...editForm, threshold: e.target.value })} required />
                </div>
              </div>

              {willTriggerAutoReorder && (
                <div className="trigger-banner">
                  <Icon name="zap" size={16} />
                  <span>MySQL Trigger Preview: Saving this will automatically place a <strong>+20 unit</strong> Pending publisher order.</span>
                </div>
              )}

              {willBlockNegative && (
                <div className="alert-error" style={{ marginBottom: 0 }}>
                  <Icon name="alert" size={16} />
                  <span>MySQL BEFORE UPDATE Trigger will reject negative stock quantities.</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.4rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingBook(null)}>{t('Cancel')}</button>
                <button type="submit" className="btn btn-success">
                  <Icon name="check" size={15} />
                  {t('Save Changes')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
