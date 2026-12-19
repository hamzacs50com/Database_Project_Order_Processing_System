import React from 'react';
import Cover from './Cover';
import { Icon } from './Icons';
import { useI18n } from '../i18n';

export default function BookCard({ book, qty, onQtyChange, onAddToCart, onQuickView }) {
  const { t } = useI18n();
  const stock = book.stock_quantity;
  const tone = stock <= 0 ? 'red' : stock < book.threshold ? 'amber' : 'green';
  return (
    <article className="bk">
      <button type="button" className="bk-stage" onClick={() => onQuickView(book)} aria-label={book.title}>
        <Cover book={book} />
      </button>
      <h3 dir="auto">{book.title}</h3>
      <p dir="auto">{book.authors}</p>
      <div className="bk-row">
        <bdi className="bk-price">${Number(book.selling_price).toFixed(2)}</bdi>
        <span className={`badge badge-${tone}`}>{stock <= 0 ? t('out') : `${stock} ${t('inStock')}`}</span>
      </div>
      <div className="bk-row">
        <div className="qty-stepper">
          <button type="button" aria-label="-" disabled={qty <= 1} onClick={() => onQtyChange(qty - 1)}><Icon name="minus" size={13} /></button>
          <span>{qty}</span>
          <button type="button" aria-label="+" disabled={qty >= stock} onClick={() => onQtyChange(qty + 1)}><Icon name="plus" size={13} /></button>
        </div>
        <button type="button" className="btn bk-add" disabled={stock <= 0} onClick={() => onAddToCart(book)}>{t('add')}</button>
      </div>
    </article>
  );
}
