import { useI18n } from '../i18n';
import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { Icon } from '../components/Icons';

export default function ProfilePage({ onProfileUpdated, notify }) {
  const { t } = useI18n();
  const [meta, setMeta] = useState({ username: '', role: '' });
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    shipping_address: '',
    password: ''
  });

  useEffect(() => {
    apiRequest('/auth/me')
      .then((u) => {
        setMeta({ username: u.username, role: u.role });
        setForm({
          first_name: u.first_name || '',
          last_name: u.last_name || '',
          email: u.email || '',
          phone_number: u.phone_number || '',
          shipping_address: u.shipping_address || '',
          password: ''
        });
      })
      .catch((err) => notify(err.message, 'error'));
  }, []);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest('/auth/me', {
        method: 'PUT',
        body: JSON.stringify(form)
      });
      notify(res.message);
      setForm((prev) => ({ ...prev, password: '' }));
      onProfileUpdated(res.user);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const initials = `${form.first_name?.[0] || ''}${form.last_name?.[0] || ''}` || meta.username?.[0] || 'U';

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h2>{t('Account Settings')}</h2>
          <p className="page-subtitle">{t('Update your contact info, shipping address, or password.')}</p>
        </div>
      </div>

      <div className="card">
        <div className="profile-header">
          <div className="avatar-lg">{initials}</div>
          <div>
            <h3 style={{ margin: 0 }}>{form.first_name} {form.last_name}</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
              <code>@{meta.username}</code>
              <span className="badge badge-indigo">{meta.role}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="form-stack">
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

          <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <label>{t('Email Address')}</label>
              <input type="email" value={form.email} onChange={update('email')} required />
            </div>
            <div>
              <label>{t('Phone Number')}</label>
              <input value={form.phone_number} onChange={update('phone_number')} required />
            </div>
          </div>

          <div>
            <label>{t('Shipping Address')}</label>
            <input value={form.shipping_address} onChange={update('shipping_address')} required />
          </div>

          <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
            <label>{t('Change Password (optional)')}</label>
            <input
              type="password"
              value={form.password}
              onChange={update('password')}
              placeholder={t('Leave blank to keep your current password')}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.35rem' }}>
            <button className="btn" type="submit" disabled={saving}>
              <Icon name="check" size={16} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
