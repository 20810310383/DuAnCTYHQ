import { useEffect, useState } from 'react';
import { api, STATUS, dateTime } from './api.js';
import { money, number } from '../utils.js';

const RANGES = [[7, '7 ngày'], [30, '30 ngày'], [90, '90 ngày'], [0, 'Tất cả']];

function Delta({ now, before }) {
  if (!before) return null;
  const change = Math.round(((now - before) / before) * 100);
  return <small className={change >= 0 ? 'good' : 'bad'}>{change >= 0 ? '▲' : '▼'} {Math.abs(change)}% so kỳ trước</small>;
}

// Biểu đồ cột dọc theo thời gian
function Columns({ title, rows, label, value, format }) {
  const max = Math.max(1, ...rows.map(value));
  return (
    <section className="panel wide">
      <h2>{title} <small>cao nhất {format(Math.max(0, ...rows.map(value)))}</small></h2>
      <div className="columns">
        {rows.map((r) => (
          <span key={label(r)} title={`${label(r)}: ${format(value(r))}`} aria-label={`${label(r)}: ${format(value(r))}`}>
            <i style={{ height: `${(value(r) / max) * 100}%` }} />
          </span>
        ))}
      </div>
      {rows.length > 0 && <div className="axis"><span>{label(rows[0])}</span><span>{label(rows.at(-1))}</span></div>}
    </section>
  );
}

// Biểu đồ thanh ngang cho từng nhóm
function Bars({ title, rows, label = (r) => r.label }) {
  const max = Math.max(1, ...rows.map((r) => r.orders));
  return (
    <section className="panel">
      <h2>{title}</h2>
      {!rows.length && <p className="muted">Chưa có dữ liệu</p>}
      {rows.slice(0, 10).map((r) => (
        <div key={label(r)} className="bar" title={r.revenue != null ? `Doanh thu ${money(r.revenue)}` : undefined}>
          <span>{label(r)}</span>
          <em><i style={{ width: `${(r.orders / max) * 100}%` }} /></em>
          <b>{number(r.orders)}</b>
        </div>
      ))}
    </section>
  );
}

export default function Dashboard({ go }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let stale = false;
    setMessage('');
    api(`/stats?days=${days}`)
      .then((d) => !stale && setData(d))
      .catch((e) => !stale && setMessage(e.message));
    return () => { stale = true; };
  }, [days]);

  if (message) return <p className="bad">{message}</p>;
  if (!data) return <p className="muted">Đang tải...</p>;
  const { totals: t, previous: p } = data;
  const tiles = [
    ['Doanh thu (không tính đơn hủy)', money(t.revenue), p && <Delta now={t.revenue} before={p.revenue} />],
    ['Đơn hàng', number(t.orders), p && <Delta now={t.orders} before={p.orders} />],
    ['Đã thu (đơn hoàn thành)', money(t.doneRevenue)],
    ['Giá trị đơn trung bình', money(t.avgOrder)],
    ['Số sản phẩm bán', number(t.pairs)],
    ['Khách hàng', number(t.customers)],
    ['Đơn chờ xử lý', number(t.pending)],
    ['Tỷ lệ hủy', `${t.cancelRate}%`],
    ['Đơn có mua kèm', `${number(t.addonOrders)} (${t.addonRate}%)`, <small>{money(t.addonRevenue)}</small>],
  ];

  return (
    <>
      <div className="toolbar">
        {RANGES.map(([value, label]) => (
          <button type="button" key={value} className={`btn${days === value ? ' primary' : ''}`} onClick={() => setDays(value)}>{label}</button>
        ))}
      </div>
      <div className="tiles">
        {tiles.map(([label, value, extra]) => (
          <div key={label} className="panel tile">
            <span>{label}</span>
            <strong>{value}</strong>
            {extra}
          </div>
        ))}
      </div>
      <div className="grid">
        <Columns title="Doanh thu theo ngày" rows={data.byDay} label={(r) => r.date} value={(r) => r.revenue} format={money} />
        <Columns title="Đơn theo ngày" rows={data.byDay} label={(r) => r.date} value={(r) => r.orders} format={(n) => `${n} đơn`} />
        <Columns title="Đơn theo giờ đặt" rows={data.byHour} label={(r) => r.label} value={(r) => r.orders} format={(n) => `${n} đơn`} />
        <Bars title="Trạng thái đơn" rows={data.byStatus} label={(r) => STATUS[r.id] ?? r.id} />
        <Bars title="Sản phẩm" rows={data.byProduct} />
        <Bars title="Tỉnh/thành" rows={data.byProvince} />
        <Bars title="Màu" rows={data.byColor} />
        <Bars title="Size" rows={data.bySize} />
        <Bars title="Số lượng mỗi đơn" rows={data.byQuantity} />
        <section className="panel wide">
          <h2>Đơn mới nhất <button type="button" className="link" onClick={() => go('/admin/don-hang')}>Xem tất cả</button></h2>
          <div className="scroll">
            <table>
              <tbody>
                {data.recent.map((o) => (
                  <tr key={o._id}>
                    <td>{dateTime(o.createdAt)}</td>
                    <td>{o.name}</td>
                    <td>{o.productName} × {o.quantity}</td>
                    <td>{money(o.total)}</td>
                    <td><span className={`status ${o.status}`}>{STATUS[o.status] ?? o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.recent.length && <p className="muted">Chưa có đơn nào</p>}
        </section>
      </div>
    </>
  );
}
