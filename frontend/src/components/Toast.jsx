import { useI18n } from '../i18n';
import React, { useEffect } from 'react';
import { Icon } from './Icons';

export default function Toast({ toast, onClose }) {
  const { t } = useI18n();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 3600);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.type || 'success'}`} role="status">
      <Icon name={toast.type === 'error' ? 'alert' : 'check'} size={18} />
      <span>{toast.message}</span>
      <button className="toast-close" onClick={onClose} aria-label={t('Dismiss')}>
        <Icon name="x" size={14} />
      </button>
    </div>
  );
}
