import { useCallback, useEffect, useState } from 'react';
import { api, STATUS, dateTime } from './api.js';
import { money } from '../utils.js';
import Pager from './Pager.jsx';

function OrderRow({ order, onChange, onRemoved }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(order.adminNote ?? '');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const code = order._id.slice(-6).toUpperCase();
  const address = [order.address, order.ward, order.district, order.state].filter(Boolean).join(', ');

  const run = async (task) => {
    setBusy(true);
    setMessage('');
    try {
      await task();
    } catch (error) {
      setMessage(error.message);
      setOpen(true);
    }
    setBusy(false);
  };
  const patch = (body) => run(async () => onChange(await api(`/orders/${order._id}`, { method: 'PATCH', body })));
  const remove = () => {
    if (!window.confirm(`Xóa hẳn đơn #${code} của ${order.name}? Không khôi phục được.`)) return;
    run(async () => {
      await api(`/orders/${order._id}`, { method: 'DELETE' });
      onRemoved();
    });
  };
  // Bấm vào chỗ trống trên dòng thì mở chi tiết
  const toggle = (e) => {
    if (!e.target.closest('a, select, button')) setOpen(!open);
  };

  return (
    <li className={open ? 'ord open' : 'ord'}>
      <div className="ord-line" onClick={toggle}>
        <div className="o-code">
          <b>#{code}</b>
          <span>{dateTime(order.createdAt)}</span>
        </div>
        <div className="o-customer">
          <b title={order.name}>{order.name}</b>
          <a href={`tel:${order.phone}`}>{order.phone}</a>
        </div>
        <div className="o-product">
          {order.image ? <img src={order.image} alt="" loading="lazy" /> : <span className="noimg">—</span>}
          <div>
            <b title={order.productName}>{order.productName}</b>
            <p>
              {order.color && <em>{order.color}</em>}
              {order.size && <em>Size {order.size}</em>}
              <em className="o-count">× {order.quantity} {order.unit}</em>
              {order.addons?.map((a) => <em className="addon" key={a.id}>+ {a.label}</em>)}
            </p>
          </div>
        </div>
        <div className="o-address" title={address}>
          <span>{address}</span>
          {order.note && <small title={order.note}>Khách: {order.note}</small>}
          {order.adminNote && <small className="shop" title={order.adminNote}>Shop: {order.adminNote}</small>}
        </div>
        <b className="o-total">{money(order.total)}</b>
        <div className="o-status">
          <select aria-label="Trạng thái" className={`status ${order.status}`} value={order.status} disabled={busy} onChange={(e) => patch({ status: e.target.value })}>
            {Object.entries(STATUS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </div>
        <button type="button" className="o-more" aria-expanded={open} aria-label={`Chi tiết đơn #${code}`} onClick={() => setOpen(!open)}>▾</button>
      </div>
      {open && (
        <div className="ord-detail">
          <div className="ord-info">
            <p><span>Địa chỉ</span>{address}</p>
            {order.note && <p><span>Khách ghi chú</span>{order.note}</p>}
            <p><span>Sản phẩm</span>{order.productName}{order.sku && ` (${order.sku})`}</p>
            {order.addons?.map((a) => <p key={a.id}><span>Mua kèm</span>{a.label} ({money(a.price)})</p>)}
            <p><span>Thanh toán</span>{money(order.total)}{order.shipping > 0 ? `, gồm ship ${money(order.shipping)}` : ', miễn phí ship'}</p>
          </div>
          <div className="toolbar">
            <input aria-label="Ghi chú của shop" placeholder="Ghi chú của shop" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
            {note !== (order.adminNote ?? '') && <button type="button" className="btn primary" disabled={busy} onClick={() => patch({ adminNote: note })}>Lưu ghi chú</button>}
            <button type="button" className="btn danger" disabled={busy} onClick={remove}>Xóa đơn</button>
          </div>
          {message && <p className="bad" role="alert">{message}</p>}
        </div>
      )}
    </li>
  );
}

export default function Orders() {
  const [query, setQuery] = useState({ q: '', status: '', page: 1 });
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    setMessage('');
    api(`/orders?${new URLSearchParams(query)}`).then(setData).catch((e) => setMessage(e.message));
  }, [query]);
  useEffect(load, [load]);

  const replace = (order) => setData((d) => ({ ...d, items: d.items.map((o) => (o._id === order._id ? { ...o, ...order } : o)) }));

  return (
    <>
      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); setQuery({ ...query, q: search, page: 1 }); }}>
        <input placeholder="Tìm tên, số điện thoại..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Lọc trạng thái" value={query.status} onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
          <option value="">Mọi trạng thái</option>
          {Object.entries(STATUS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <button className="btn primary">Tìm</button>
        <button type="button" className="btn" onClick={load}>Tải lại</button>
      </form>
      {message && <p className="bad">{message}</p>}
      {!data && !message && <p className="muted">Đang tải...</p>}
      {data?.items.length > 0 && (
        <ul className="ord-list">
          <li className="ord-head" aria-hidden="true">
            <span>Đơn</span><span>Khách hàng</span><span>Sản phẩm</span><span>Địa chỉ</span><span>Tổng tiền</span><span>Trạng thái</span>
          </li>
          {data.items.map((o) => <OrderRow key={o._id} order={o} onChange={replace} onRemoved={load} />)}
        </ul>
      )}
      {data && !data.items.length && <p className="muted">Không có đơn nào.</p>}
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={(page) => setQuery({ ...query, page })} />}
    </>
  );
}
