import { useState } from 'react';
import { MENU, SECTIONS } from './sections.js';
import Icon from './Icon.jsx';

const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

// Gõ không dấu thì tìm bỏ dấu, gõ có dấu thì khớp đúng dấu; so từ đầu mỗi từ
function matcher(query) {
  const q = query.normalize('NFC').toLowerCase().trim();
  const clean = fold(q) === q ? fold : (s) => s;
  const words = q.split(/\s+/);
  return {
    words,
    has: (text) => {
      const hay = ` ${clean(text.normalize('NFC').toLowerCase()).replace(/[^\p{L}\p{N}]+/gu, ' ')}`;
      return (word) => hay.includes(` ${word}`);
    },
  };
}

// Tìm trong tên các mục, rồi tới tên từng ô nhập đang có trên trang
function search(query, body) {
  if (!query.trim()) return [];
  const { words, has } = matcher(query);
  const sections = Object.values(SECTIONS)
    .filter((s) => words.every(has(`${s.name} ${s.hint} ${s.keywords}`)))
    .map((s) => ({ id: s.id, text: s.name }));

  const fields = [];
  const seen = new Set();
  for (const box of body.querySelectorAll('[data-section]')) {
    const id = box.dataset.section;
    for (const el of box.querySelectorAll('label.f, .media-input > label, label.check, h3')) {
      const text = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join('').trim();
      const key = `${id}|${text}`;
      if (!text || seen.has(key)) continue;
      seen.add(key);
      if (words.some(has(text)) && words.every(has(`${text} ${SECTIONS[id].name}`))) fields.push({ id, text, el });
    }
  }
  return [...sections, ...fields].slice(0, 12);
}

// Mở các khung đang gập quanh ô cần tìm, cuộn tới và tô sáng
function reveal(el) {
  for (let node = el.parentElement; node; node = node.parentElement) {
    if (node.tagName === 'DETAILS') node.open = true;
    if (node.classList.contains('list-item') && !node.classList.contains('open')) node.querySelector('.list-head')?.click();
  }
  setTimeout(() => {
    el.scrollIntoView({ block: 'center' });
    // Trên điện thoại không tự đặt con trỏ, tránh bàn phím bật lên che màn hình
    if (window.matchMedia('(min-width: 1200px)').matches) {
      const input = el.control ?? el.querySelector('input, textarea, select');
      input?.focus({ preventScroll: true });
    }
    el.classList.add('found');
    setTimeout(() => el.classList.remove('found'), 2500);
  }, 60);
}

export default function ProductNav({ tab, onOpen, bodyRef }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);

  const type = (value) => {
    setQuery(value);
    setResults(search(value, bodyRef.current));
  };
  const go = (id, el) => {
    type('');
    setOpen(false);
    onOpen(id, !el);
    if (el) setTimeout(() => reveal(el), 0);
  };
  const keys = (e) => {
    if (e.key === 'Escape') type('');
    if (e.key === 'Enter' && results.length) go(results[0].id, results[0].el);
  };

  return (
    <nav className="pnav" aria-label="Các mục của sản phẩm">
      <input type="search" className="pnav-search" placeholder="Tìm ô cần sửa…" aria-label="Tìm ô cần sửa" value={query} onChange={(e) => type(e.target.value)} onKeyDown={keys} />
      {query.trim() ? (
        <div className="pnav-results">
          {results.map((r) => (
            <button type="button" key={`${r.id}|${r.text}|${r.el ? 'f' : 's'}`} onClick={() => go(r.id, r.el)}>
              <b>{r.text}</b>
              <small>{r.el ? `trong mục ${SECTIONS[r.id].name}` : SECTIONS[r.id].hint}</small>
            </button>
          ))}
          {!results.length && <p>Không thấy. Thử từ khác, ví dụ “giá”, “video”, “điện thoại”.</p>}
        </div>
      ) : (
        <>
          <button type="button" className="pnav-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span>Mục: <b>{SECTIONS[tab].name}</b></span>
            <i>{open ? 'Đóng ▴' : 'Đổi mục ▾'}</i>
          </button>
          <div className={`pnav-list${open ? ' open' : ''}`}>
            {MENU.map(({ group, items }) => (
              <div key={group}>
                <h3>{group}</h3>
                {items.map((s) => (
                  <button type="button" key={s.id} className={tab === s.id ? 'on' : ''} aria-current={tab === s.id} onClick={() => go(s.id)}>
                    <Icon name={s.id} />
                    <span>
                      <b>{s.name}</b>
                      <small>{s.hint}</small>
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </nav>
  );
}
