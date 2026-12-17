import React from 'react';
import { Icon, CATEGORY_META } from './Icons';

export default function BookCard({ book, index, qty, onQtyChange, onAddToCart, onQuickView }) {
  const meta = CATEGORY_META[book.category] || CATEGORY_META.Science;

  const stockBadge = () => {
    if (book.stock_quantity <= 0) {
      return <span className="badge badge-red">Out of stock</span>;
    }
    if (book.stock_quantity < book.threshold) {
      return <span className="badge badge-amber">Low: {book.stock_quantity} left</span>;
    }
    return <span className="badge badge-green">{book.stock_quantity} in stock</span>;
  };

  return (
    <article
      className="book-card stagger-in"
      style={{ animationDelay: `${Math.min(index * 45, 420)}ms` }}
    >
      <button
        type="button"
        className="book-cover-stage"
        onClick={() => onQuickView(book)}
        style={{ background: meta.bg }}
        title="Click for book details & publisher info"
      >
        <div className="book-spine" style={{ background: meta.spine }} />
        <div className="book-cover-sheen" />
        <div className="book-cover-content">
          <div className="book-cover-top">
            <span className="book-cover-tag">{book.category}</span>
            <span className="book-cover-year">{book.publication_year}</span>
          </div>
          <div className="book-cover-title">{book.title}</div>
          <div className="book-cover-bottom">
            <span className="book-cover-isbn">{book.isbn}</span>
            <span className="book-cover-hint">
              Quick view <Icon name="arrowRight" size={12} />
            </span>
          </div>
        </div>
      </button>

      <div className="book-body">
        <button
          type="button"
          className="book-title-btn"
          onClick={() => onQuickView(book)}
        >
          {book.title}
        </button>
        <div className="book-author">{book.authors || 'Unknown Author'}</div>
        <div className="book-meta">{book.publisher_name}</div>

        <div className="book-footer">
          <div className="book-price-row">
            <span className="book-price">
              <span className="price-currency">$</span>
              {Number(book.selling_price).toFixed(2)}
            </span>
            {stockBadge()}
          </div>

          <div className="qty-row">
            <div className="qty-stepper">
              <button
                type="button"
                disabled={book.stock_quantity <= 0 || qty <= 1}
                onClick={() => onQtyChange(qty - 1)}
                aria-label="Decrease quantity"
              >
                <Icon name="minus" size={13} />
              </button>
              <span>{qty}</span>
              <button
                type="button"
                disabled={book.stock_quantity <= 0 || qty >= book.stock_quantity}
                onClick={() => onQtyChange(qty + 1)}
                aria-label="Increase quantity"
              >
                <Icon name="plus" size={13} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-sm btn-add"
              disabled={book.stock_quantity <= 0}
              onClick={() => onAddToCart(book)}
            >
              <Icon name="cart" size={14} />
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
