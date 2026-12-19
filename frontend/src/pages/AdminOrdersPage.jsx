import { useI18n } from '../i18n';
import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { Icon } from '../components/Icons';

export default function AdminOrdersPage({ notify }) {
  const { t } = useI18n();
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('All');

  const loadOrders = async () => {
    try {
      const data = await apiRequest('/orders/publisher');
      setOrders(data);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const confirmOrder = async (orderId) => {
    try {
      const res = await apiRequest(`/orders/publisher/${orderId}/confirm`, { method: 'PATCH' });
      notify(res.message);
      loadOrders();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const pendingCount = orders.filter((o) => o.status === 'Pending').length;
  const visible = orders.filter((o) => filter === 'All' || o.status === filter);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{t('Publisher Replenishment Orders')}</h2>
          <p className="page-subtitle">
            {t('Confirming a pending order adds its quantity to the stock automatically.')}
          </p>
        </div>
        <div className="pill-row" style={{ marginTop: 0 }}>
          {['All', 'Pending', 'Confirmed'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`pill-btn ${filter === tab ? 'active' : ''}`}
              onClick={() => setFilter(tab)}
            >
              {tab} {tab === 'Pending' ? `(${pendingCount})` : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t('Order ID')}</th>
              <th>{t('Book')}</th>
              <th>{t('Publisher')}</th>
              <th>{t('Qty Ordered')}</th>
              <th>{t('Current Stock')}</th>
              <th>{t('Order Date')}</th>
              <th>{t('Status')}</th>
              <th>{t('Action')}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((o) => (
              <tr key={o.order_id}>
                <td><strong>#{o.order_id}</strong></td>
                <td>
                  <strong>{o.title}</strong>
                  <div><code>{o.isbn}</code></div>
                </td>
                <td>{o.publisher_name}</td>
                <td><strong>+{o.quantity}</strong></td>
                <td>{o.stock_quantity}</td>
                <td>{new Date(o.order_date).toLocaleDateString()}</td>
                <td>
                  <span className={o.status === 'Confirmed' ? 'badge badge-green' : 'badge badge-amber'}>
                    {t(o.status)}
                  </span>
                </td>
                <td>
                  {o.status === 'Pending' ? (
                    <button className="btn btn-success btn-sm" onClick={() => confirmOrder(o.order_id)}>
                      <Icon name="check" size={14} />
                      {t('Confirm Receipt')}
                    </button>
                  ) : (
                    <span style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>{t('Restocked')}</span>
                  )}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', color: 'var(--muted)', padding: '2rem' }}>
                  No {filter.toLowerCase()} publisher orders found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
