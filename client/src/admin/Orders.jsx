import { useCallback, useEffect, useState } from 'react';
import { api, STATUS, dateTime } from './api.js';
import { money } from '../utils.js';
import Pager from './Pager.jsx';

function OrderCard({ order, onChange, onRemoved }) {
  const [note, setNote] = useState(order.adminNote ?? '');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const code = order._id.slice(-6).toUpperCase();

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
  const patch = (body) => run(async () => onChange(await api(`/orders/${order._id}`, { method: 'PATCH', body })));
  const remove = () => {
    if (!window.confirm(`Xóa hẳn đơn #${code} của ${order.name}? Không khôi phục được.`)) return;
    run(async () => {
      await api(`/orders/${order._id}`, { method: 'DELETE' });
      onRemoved();
    });
  };

  return (
    <article className="panel order-card">
      <header>
        <b>#{code}</b>
        <span className="muted">{dateTime(order.createdAt)}</span>
        <select aria-label="Trạng thái" className={`status ${order.status}`} value={order.status} disabled={busy} onChange={(e) => patch({ status: e.target.value })}>
          {Object.entries(STATUS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </header>
      <div className="order-body">
        <div>
          <b>{order.name}</b> · <a href={`tel:${order.phone}`}>{order.phone}</a>
          <p>{[order.address, order.ward, order.district, order.state].filter(Boolean).join(', ')}</p>
          {order.note && <p className="muted">Khách ghi chú: {order.note}</p>}
        </div>
        <div>
          <p><b>{order.productName}</b>{order.sku && ` (${order.sku})`}</p>
          <p>{[`${order.quantity} ${order.unit || ''}`, order.color, order.size && `size ${order.size}`].filter(Boolean).join(' · ')}</p>
          {order.addons?.map((a) => <p key={a.id}>+ Mua kèm: {a.label} ({money(a.price)})</p>)}
          <p className="total">{money(order.total)} {order.shipping > 0 && <small className="muted">gồm ship {money(order.shipping)}</small>}</p>
        </div>
      </div>
      <div className="toolbar">
        <input aria-label="Ghi chú của shop" placeholder="Ghi chú của shop" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        {note !== (order.adminNote ?? '') && <button type="button" className="btn primary" disabled={busy} onClick={() => patch({ adminNote: note })}>Lưu ghi chú</button>}
        <button type="button" className="btn danger" disabled={busy} onClick={remove}>Xóa</button>
      </div>
      {message && <p className="bad" role="alert">{message}</p>}
    </article>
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

  const replace = (order) => setData((d) => ({ ...d, items: d.items.map((o) => (o._id === order._id ? order : o)) }));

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
      {data?.items.map((o) => <OrderCard key={o._id} order={o} onChange={replace} onRemoved={load} />)}
      {data && !data.items.length && <p className="muted">Không có đơn nào.</p>}
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={(page) => setQuery({ ...query, page })} />}
    </>
  );
}
