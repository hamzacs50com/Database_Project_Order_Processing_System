import React, { useState } from 'react';
import { CATEGORY_META } from './Icons';

export default function Cover({ book }) {
  const [failed, setFailed] = useState(false);
  const meta = CATEGORY_META[book.category] || CATEGORY_META.Science;
  return (
    <span className="cv" style={{ background: meta.bg }}>
      <span className="cv-face" dir="auto"><b>{book.title}</b><small>{book.authors}</small></span>
      {!failed && <img alt="" loading="lazy" onError={() => setFailed(true)}
        src={`https://covers.openlibrary.org/b/isbn/${book.isbn.replace(/-/g, '')}-L.jpg?default=false`} />}
    </span>
  );
}
