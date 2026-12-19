import { useI18n } from '../i18n';
import React, { useState } from 'react';
import { apiRequest } from '../api';
import { Icon } from '../components/Icons';

export default function AuthPage({ onAuthSuccess }) {
  const { t } = useI18n();
  const [mode, setMode] = useState('login');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    username: '',
    password: '',
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    shipping_address: ''
  });

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const fillDemo = (username) => {
    setMode('login');
    setError('');
    setForm((prev) => ({ ...prev, username, password: 'password123' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/signup';
      const payload = mode === 'login'
        ? { username: form.username, password: form.password }
        : form;
      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-shell">
        <div className="auth-hero">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.68rem', marginBottom: '2rem' }}>
              <div className="brand-mark">
                <Icon name="book" size={19} />
              </div>
              <span className="serif" style={{ fontWeight: 700, fontSize: '1.2rem' }}>
                {t('brand')}
              </span>
            </div>
            <h1>{t('Curated Knowledge, Seamlessly Ordered.')}</h1>
            <p>
              {t('authText')}
            </p>
          </div>

          <div className="demo-box">
            <div className="demo-box-title">
              <Icon name="sparkles" size={13} />
              {t('Quick Demo Access — password123')}
            </div>
            <div className="demo-btn-list">
              <button type="button" className="demo-account-btn" onClick={() => fillDemo('admin')}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Icon name="shield" size={14} />
                  <strong>admin</strong>
                </span>
                <span className="demo-role-tag">{t('Admin')}</span>
              </button>
              <button type="button" className="demo-account-btn" onClick={() => fillDemo('sara_hassan')}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Icon name="user" size={14} />
                  <strong>sara_hassan</strong>
                </span>
                <span className="demo-role-tag">{t('Top Customer')}</span>
              </button>
              <button type="button" className="demo-account-btn" onClick={() => fillDemo('ahmed_ali')}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Icon name="user" size={14} />
                  <strong>ahmed_ali</strong>
                </span>
                <span className="demo-role-tag">{t('Customer')}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="segmented">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => { setMode('login'); setError(''); }}
            >
              {t('Sign In')}
            </button>
            <button
              type="button"
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => { setMode('signup'); setError(''); }}
            >
              {t('Create Account')}
            </button>
          </div>

          <h2 className="serif" style={{ fontSize: '1.7rem', marginBottom: '0.2rem' }}>
            {mode === 'login' ? t('Welcome back') : t('Create your account')}
          </h2>
          <p className="page-subtitle" style={{ marginBottom: '1.3rem' }}>
            {mode === 'login'
              ? t('Sign in with your credentials or click a demo account.')
              : t('Join Alexandria Bookstore to start browsing and ordering.')}
          </p>

          {error && (
            <div className="alert-error">
              <Icon name="alert" size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-stack">
            <div>
              <label>{t('Username')}</label>
              <input value={form.username} onChange={update('username')} placeholder="e.g. sara_hassan" required />
            </div>

            <div>
              <label>{t('Password')}</label>
              <div className="password-wrap">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={update('password')}
                  placeholder={t('Enter password')}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={t('Toggle password visibility')}
                >
                  <Icon name="eye" size={16} />
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <>
                <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div>
                    <label>{t('First Name')}</label>
                    <input value={form.first_name} onChange={update('first_name')} required />
                  </div>
                  <div>
                    <label>{t('Last Name')}</label>
                    <input value={form.last_name} onChange={update('last_name')} required />
                  </div>
                </div>
                <div>
                  <label>{t('Email Address')}</label>
                  <input type="email" value={form.email} onChange={update('email')} placeholder={t('you@example.com')} required />
                </div>
                <div>
                  <label>{t('Phone Number')}</label>
                  <input value={form.phone_number} onChange={update('phone_number')} placeholder="+20..." required />
                </div>
                <div>
                  <label>{t('Shipping Address')}</label>
                  <input value={form.shipping_address} onChange={update('shipping_address')} placeholder={t('Street, District, City')} required />
                </div>
              </>
            )}

            <button className="btn btn-block" type="submit" disabled={loading} style={{ marginTop: '0.4rem', padding: '0.75rem' }}>
              {loading ? t('Please wait...') : mode === 'login' ? t('Sign In') : t('Create Customer Account')}
              {!loading && <Icon name="arrowRight" size={15} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
