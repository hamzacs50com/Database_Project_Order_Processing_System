import { useI18n } from '../i18n';
import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { Icon, CATEGORY_META } from '../components/Icons';

export default function CartPage({ onCartUpdated, onGoCatalog, onGoOrders, notify }) {
  const { t } = useI18n();
  const [cart, setCart] = useState({ items: [], total_price: 0 });
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadCart = async () => {
    try {
      const data = await apiRequest('/cart');
      setCart(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const formatCardNumber = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiry = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const removeItem = async (isbn, title) => {
    try {
      await apiRequest(`/cart/items/${encodeURIComponent(isbn)}`, { method: 'DELETE' });
      notify(`Removed "${title}" from cart`);
      await loadCart();
      onCartUpdated();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/cart/checkout', {
        method: 'POST',
        body: JSON.stringify({ card_number: cardNumber, card_expiry: cardExpiry })
      });
      notify(`Order #${res.order_id} completed! Total: $${Number(res.total_price).toFixed(2)}`);
      setCardNumber('');
      setCardExpiry('');
      await loadCart();
      onCartUpdated();
      if (onGoOrders) onGoOrders();
    } catch (err) {
      setError(err.message);
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const totalItems = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const displayCard = cardNumber || '•••• •••• •••• ••••';
  const displayExpiry = cardExpiry || 'MM/YY';

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{t('Shopping Cart & Checkout')}</h2>
          <p className="page-subtitle">
            {totalItems === 0 ? 'Your bag is waiting for a great book.' : `${totalItems} item${totalItems === 1 ? '' : 's'} ready for checkout`}
          </p>
        </div>
        <button className="btn btn-secondary" onClick={onGoCatalog}>
          <Icon name="book" size={15} />
          {t('Continue Shopping')}
        </button>
      </div>

      <div className="cart-layout">
        <div className="card">
          {cart.items.length === 0 ? (
            <div className="empty-state">
              <Icon name="cart" size={40} />
              <h3>{t('Your cart is empty')}</h3>
              <p>{t('Browse our bookstore catalog to add books to your cart.')}</p>
              <button className="btn" onClick={onGoCatalog}>
                {t('Explore Catalog')}
                <Icon name="arrowRight" size={15} />
              </button>
            </div>
          ) : (
            <div>
              {cart.items.map((item, idx) => {
                const palettes = Object.values(CATEGORY_META);
                const bg = palettes[idx % palettes.length].bg;
                return (
                  <div className="cart-item-row stagger-in" style={{ animationDelay: `${idx * 45}ms` }} key={item.isbn}>
                    <div className="cart-item-thumb" style={{ background: bg }}>
                      {t('BOOK')}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{item.title}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        <code>{item.isbn}</code> &nbsp;•&nbsp; ${Number(item.selling_price).toFixed(2)} each &nbsp;•&nbsp; Qty: <strong>{item.quantity}</strong>
                      </div>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '1.08rem', marginRight: '0.45rem' }}>
                      ${Number(item.line_total).toFixed(2)}
                    </div>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => removeItem(item.isbn, item.title)}
                      title={t('Remove item')}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card sticky-card">
          {/* Live Interactive Credit Card Preview */}
          <div className="credit-card-visual">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 1 }}>
              <div className="cc-chip" />
              <span style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.1em', opacity: 0.9 }}>
                ALEXANDRIA PAY
              </span>
            </div>
            <div className="cc-number" style={{ position: 'relative', zIndex: 1 }}>
              {displayCard}
            </div>
            <div className="cc-bottom" style={{ position: 'relative', zIndex: 1 }}>
              <div>
                <div>{t('Amount Due')}</div>
                <div className="cc-value">${Number(cart.total_price).toFixed(2)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div>{t('Expires')}</div>
                <div className="cc-value">{displayExpiry}</div>
              </div>
            </div>
          </div>

          <div className="summary-row">
            <span>Subtotal ({totalItems} items)</span>
            <span>${Number(cart.total_price).toFixed(2)}</span>
          </div>
          <div className="summary-row">
            <span>{t('Shipping')}</span>
            <span className="badge badge-green">{t('Free Express')}</span>
          </div>
          <div className="summary-row summary-total">
            <span>{t('Total')}</span>
            <span>${Number(cart.total_price).toFixed(2)}</span>
          </div>

          {error && (
            <div className="alert-error" style={{ marginTop: '1rem', marginBottom: 0 }}>
              <Icon name="alert" size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleCheckout} className="form-stack" style={{ marginTop: '1.15rem' }}>
            <div>
              <label>{t('Credit Card Number')}</label>
              <input
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                placeholder="4532 0151 1283 0366"
                required
                disabled={cart.items.length === 0}
              />
            </div>
            <div>
              <label>{t('Expiry Date (MM/YY)')}</label>
              <input
                value={cardExpiry}
                onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                placeholder="08/28"
                required
                disabled={cart.items.length === 0}
              />
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={cart.items.length === 0}
              onClick={() => {
                setCardNumber('4532 0151 1283 0366');
                setCardExpiry('08/28');
                setError('');
              }}
            >
              <Icon name="zap" size={14} />
              {t('Auto-Fill Valid Test Card')}
            </button>
            <button
              className="btn btn-success btn-block"
              type="submit"
              disabled={cart.items.length === 0 || submitting}
              style={{ padding: '0.78rem' }}
            >
              <Icon name="check" size={16} />
              {submitting ? 'Processing Payment...' : `Complete Checkout ($${Number(cart.total_price).toFixed(2)})`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
