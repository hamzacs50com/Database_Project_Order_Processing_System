import { useI18n } from '../i18n';
import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { Icon } from '../components/Icons';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];

export default function AdminReportsPage({ notify }) {
  const { t } = useI18n();
  const today = new Date().toISOString().slice(0, 10);
  const threeMonthsAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [startDate, setStartDate] = useState(threeMonthsAgo);
  const [endDate, setEndDate] = useState(today);
  const [salesReport, setSalesReport] = useState(null);

  const [topCustomers, setTopCustomers] = useState([]);
  const [category, setCategory] = useState('Science');
  const [topBooks, setTopBooks] = useState([]);

  const [isbnQuery, setIsbnQuery] = useState('978-0-262-03384-8');
  const [replenishReport, setReplenishReport] = useState(null);
  const [pendingOrders, setPendingOrders] = useState([]);

  const loadSales = async () => {
    try {
      const data = await apiRequest(`/reports/sales?startDate=${startDate}&endDate=${endDate}`);
      setSalesReport(data);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const loadTopBooks = async (cat = category) => {
    try {
      const data = await apiRequest(`/reports/top-books?category=${encodeURIComponent(cat)}`);
      setTopBooks(data);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const loadReplenish = async () => {
    try {
      const data = await apiRequest(`/reports/book-replenishments?isbn=${encodeURIComponent(isbnQuery)}`);
      setReplenishReport(data);
    } catch (err) {
      notify(err.message, 'error');
      setReplenishReport(null);
    }
  };

  useEffect(() => {
    loadSales();
    apiRequest('/reports/top-customers').then(setTopCustomers).catch((e) => notify(e.message, 'error'));
    loadTopBooks('Science');
    loadReplenish();
    apiRequest('/reports/pending-orders').then(setPendingOrders).catch((e) => notify(e.message, 'error'));
  }, []);

  const maxCustomerSpent = Math.max(1, ...topCustomers.map((c) => Number(c.total_spent)));
  const maxBookCopies = Math.max(1, ...topBooks.map((b) => Number(b.total_copies_sold)));

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{t('Analytics & System Reports')}</h2>
          <p className="page-subtitle">{t('Sales, top customers, bestsellers and pending restocks.')}</p>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">{t('Books Sold (Period)')}</div>
          <div className="kpi-value">{salesReport ? salesReport.summary.total_books_sold : '—'}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">{t('Total Revenue')}</div>
          <div className="kpi-value" style={{ color: 'var(--success)' }}>
            {salesReport ? `$${Number(salesReport.summary.total_revenue).toFixed(2)}` : '—'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">{t('Completed Orders')}</div>
          <div className="kpi-value">{salesReport ? salesReport.summary.total_orders : '—'}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">{t('Pending Restocks')}</div>
          <div className="kpi-value" style={{ color: pendingOrders.length > 0 ? 'var(--warning)' : 'var(--text)' }}>
            {pendingOrders.length}
          </div>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="card">
        <h3>1. Sales in Time Period</h3>
        <div className="form-grid" style={{ maxWidth: 660 }}>
          <div>
            <label>{t('Start Date')}</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <label>{t('End Date')}</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn" onClick={loadSales}>
              <Icon name="chart" size={15} />
              {t('Update Report')}
            </button>
          </div>
        </div>
      </div>

      <div className="grid-2">
        {/* Report 2: Top 5 Customers */}
        <div className="card">
          <h3>2. Top 5 Customers (Last 3 Months)</h3>
          {topCustomers.length === 0 ? (
            <p className="page-subtitle">{t('No sales in the last 3 months.')}</p>
          ) : (
            <div className="bar-list">
              {topCustomers.map((c, idx) => (
                <div key={c.user_id}>
                  <div className="bar-item-top">
                    <span>
                      <strong>#{idx + 1} {c.full_name}</strong>{' '}
                      <span style={{ color: 'var(--muted)' }}>({c.order_count} orders)</span>
                    </span>
                    <strong>${Number(c.total_spent).toFixed(2)}</strong>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${(Number(c.total_spent) / maxCustomerSpent) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Report 3: Top 3 Books in Category */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.9rem' }}>
            <h3 style={{ margin: 0 }}>3. Top 3 Books</h3>
            <select
              style={{ width: 'auto', minWidth: 140 }}
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                loadTopBooks(e.target.value);
              }}
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="bar-list">
            {topBooks.map((b, idx) => (
              <div key={b.isbn}>
                <div className="bar-item-top">
                  <span><strong>#{idx + 1} {b.title}</strong></span>
                  <strong>{b.total_copies_sold} sold</strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill bar-fill-green"
                    style={{ width: `${(Number(b.total_copies_sold) / maxBookCopies) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-2">
        {/* Report 4 */}
        <div className="card">
          <h3>4. Replenishment Count by Book</h3>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
            <input value={isbnQuery} onChange={(e) => setIsbnQuery(e.target.value)} placeholder={t('Enter Book ISBN')} />
            <button className="btn" onClick={loadReplenish}>{t('Check')}</button>
          </div>
          {replenishReport && (
            <div style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)', borderRadius: 10, padding: '1rem' }}>
              <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{replenishReport.title}</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                {t('Ordered from publisher')} <strong>{replenishReport.times_ordered}</strong> time(s) •{' '}
                <strong>{replenishReport.total_units_ordered}</strong> {t('total units')}
              </div>
            </div>
          )}
        </div>

        {/* Report 5 */}
        <div className="card">
          <h3>5. Pending Publisher Orders</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('Order ID')}</th>
                  <th>{t('ISBN')}</th>
                  <th>{t('Qty')}</th>
                  <th>{t('Date')}</th>
                </tr>
              </thead>
              <tbody>
                {pendingOrders.map((po) => (
                  <tr key={po.order_id}>
                    <td><strong>#{po.order_id}</strong></td>
                    <td><code>{po.isbn}</code></td>
                    <td><strong>{po.quantity}</strong></td>
                    <td>{new Date(po.order_date).toLocaleDateString()}</td>
                  </tr>
                ))}
                {pendingOrders.length === 0 && (
                  <tr>
                    <td colSpan="4" style={{ color: 'var(--muted)', textAlign: 'center', padding: '1rem' }}>
                      {t('All publisher orders are confirmed.')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
