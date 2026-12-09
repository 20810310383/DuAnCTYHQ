import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { money } from '../utils.js';
import { productPath } from '../router.js';

export default function Products({ go }) {
  const [list, setList] = useState(null);
  const [name, setName] = useState('');
  const [copyFrom, setCopyFrom] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api('/products').then(setList).catch((e) => setMessage(e.message));
  }, []);
  useEffect(load, [load]);

  const run = async (task) => {
    setBusy(true);
    setMessage('');
    try {
      await task();
    } catch (error) {
      setMessage(error.message);
    }
    setBusy(false);
  };

  const create = (e) => {
    e.preventDefault();
    run(async () => {
      const product = await api('/products', { method: 'POST', body: { name, copyFrom: copyFrom || undefined } });
      go(`/admin/san-pham/${product.slug}`);
    });
  };

  const save = (slug, changes) => run(async () => {
    const product = await api(`/products/${slug}`);
    await api(`/products/${slug}`, { method: 'PUT', body: { ...product, ...changes } });
    load();
  });

  // Đổi chỗ với sản phẩm bên cạnh rồi đánh lại số thứ tự
  const move = (index, step) => run(async () => {
    const next = [...list];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    for (const [order, item] of next.entries()) {
      if (item.sortOrder === order) continue;
      const product = await api(`/products/${item.slug}`);
      await api(`/products/${item.slug}`, { method: 'PUT', body: { ...product, sortOrder: order } });
    }
    load();
  });

  const remove = (p) => {
    if (!window.confirm(`Xóa hẳn sản phẩm "${p.name}"? Không khôi phục được. Nếu chỉ muốn tạm ngừng bán, hãy bấm Ẩn.`)) return;
    run(async () => {
      await api(`/products/${p.slug}`, { method: 'DELETE' });
      load();
    });
  };

  return (
    <>
      <form className="panel" onSubmit={create}>
        <h2>Thêm sản phẩm mới</h2>
        <div className="toolbar">
          <input required placeholder="Tên sản phẩm" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
          <select aria-label="Sao chép nội dung từ" value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
            <option value="">Tạo trống</option>
            {list?.map((p) => <option key={p.slug} value={p.slug}>Sao chép từ: {p.name}</option>)}
          </select>
          <button className="btn primary" disabled={busy}>Tạo sản phẩm</button>
        </div>
        <p className="muted">Sản phẩm mới đang ở trạng thái ẩn. Điền SKU, giá, ảnh xong thì bật “Hiển thị trên web”.</p>
      </form>
      {message && <p className="bad" role="alert">{message}</p>}
      {!list && !message && <p className="muted">Đang tải...</p>}
      {list?.map((p, i) => (
        <article key={p.slug} className="panel product-row">
          {p.image ? <img src={p.image} alt="" /> : <span className="noimg">Chưa có ảnh</span>}
          <div>
            <b>{p.name}</b>
            <p className="muted">SKU: {p.sku || '(chưa có)'} · {money(p.price)}</p>
            <span className={`status ${p.published ? 'done' : 'cancelled'}`}>{p.published ? 'Đang hiển thị' : 'Đang ẩn'}</span>
          </div>
          <div className="toolbar">
            <button type="button" className="btn" disabled={busy || i === 0} aria-label="Đưa lên" onClick={() => move(i, -1)}>↑</button>
            <button type="button" className="btn" disabled={busy || i === list.length - 1} aria-label="Đưa xuống" onClick={() => move(i, 1)}>↓</button>
            <button type="button" className="btn primary" onClick={() => go(`/admin/san-pham/${p.slug}`)}>Sửa</button>
            <button type="button" className="btn" disabled={busy} onClick={() => save(p.slug, { published: !p.published })}>{p.published ? 'Ẩn' : 'Hiển thị'}</button>
            {p.published && <a className="btn" href={productPath(p.slug)} target="_blank" rel="noreferrer">Xem</a>}
            <button type="button" className="btn danger" disabled={busy || list.length < 2} onClick={() => remove(p)}>Xóa</button>
          </div>
        </article>
      ))}
      <p className="muted">Sản phẩm đứng đầu danh sách (đang hiển thị) là sản phẩm ở trang chủ.</p>
    </>
  );
}
