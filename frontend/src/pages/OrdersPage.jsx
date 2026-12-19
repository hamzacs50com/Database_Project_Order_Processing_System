import { useI18n } from '../i18n';
import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { Icon } from '../components/Icons';

export default function OrdersPage({ onGoCatalog }) {
  const { t } = useI18n();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/orders/my')
      .then(setOrders)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{t('My Order History')}</h2>
          <p className="page-subtitle">
            {loading ? 'Loading your orders...' : `${orders.length} past order${orders.length === 1 ? '' : 's'}`}
          </p>
        </div>
      </div>

      {error && (
        <div className="alert-error">
          <Icon name="alert" size={16} />
          <span>{error}</span>
        </div>
      )}

      {!loading && orders.length === 0 ? (
        <div className="card empty-state">
          <Icon name="package" size={38} />
          <h3>{t('No past orders yet')}</h3>
          <p>{t('Once you complete a checkout, your order receipts will appear here.')}</p>
          {onGoCatalog && (
            <button className="btn" onClick={onGoCatalog}>{t('Explore Catalog')}</button>
          )}
        </div>
      ) : (
        orders.map((order) => (
          <div key={order.order_id} className="card">
            <div className="order-card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <span className="badge badge-indigo">Order #{order.order_id}</span>
                <span style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                  {new Date(order.order_date).toLocaleString()}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <span className="badge badge-green">
                  <Icon name="card" size={12} /> •••• {order.card_last4}
                </span>
                <strong style={{ fontSize: '1.1rem' }}>${Number(order.total_price).toFixed(2)}</strong>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t('ISBN')}</th>
                    <th>{t('Book Title')}</th>
                    <th>{t('Qty')}</th>
                    <th>{t('Unit Price')}</th>
                    <th>{t('Subtotal')}</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.isbn}>
                      <td><code>{item.isbn}</code></td>
                      <td><strong>{item.title}</strong></td>
                      <td>{item.quantity}</td>
                      <td>${Number(item.unit_price).toFixed(2)}</td>
                      <td><strong>${(Number(item.unit_price) * item.quantity).toFixed(2)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
