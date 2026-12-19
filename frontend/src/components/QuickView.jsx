import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import Cover from './Cover';
import { Icon } from './Icons';
import { useI18n } from '../i18n';

// Portal to <body> so the dialog is always centred on the screen.
export default function QuickView({ book, qty, onQty, onClose, onAdd }) {
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, []);
  const stock = book.stock_quantity;
  return createPortal(
    <div className="qv-back" onClick={onClose}>
      <div className="qv" role="dialog" aria-modal="true" aria-label={book.title} onClick={(e) => e.stopPropagation()}>
        <button className="qv-x" onClick={onClose} aria-label={t('close')} autoFocus><Icon name="x" size={18} /></button>
        <div className="qv-art"><Cover book={book} /></div>
        <div className="qv-info">
          <span className="qv-cat">{t(book.category)}, <bdi>{book.publication_year}</bdi></span>
          <h2 dir="auto">{book.title}</h2>
          <p>{t('by')} <bdi>{book.authors}</bdi></p>
          <bdi className="qv-price">${Number(book.selling_price).toFixed(2)}</bdi>
          <p>{stock > 0 ? `${stock} ${t('copies')}` : t('out')}</p>
          <dl>
            <dt>{t('publisher')}</dt>
            <dd dir="auto">{book.publisher_name}<br />{book.publisher_address}<br /><bdi>{book.publisher_phone}</bdi></dd>
            <dt>ISBN</dt><dd><bdi>{book.isbn}</bdi></dd>
          </dl>
          <div className="bk-row">
            <div className="qty-stepper">
              <button aria-label="-" disabled={qty <= 1} onClick={() => onQty(qty - 1)}><Icon name="minus" size={13} /></button>
              <span>{qty}</span>
              <button aria-label="+" disabled={qty >= stock} onClick={() => onQty(qty + 1)}><Icon name="plus" size={13} /></button>
            </div>
            <button className="btn bk-add" disabled={stock <= 0} onClick={onAdd}>{t('add')}</button>
          </div>
        </div>
      </div>
    </div>, document.body);
}
