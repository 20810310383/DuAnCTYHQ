import { useEffect, useState } from 'react';
import { api, dateTime } from './api.js';
import { money } from '../utils.js';
import Pager from './Pager.jsx';

export default function Customers() {
  const [query, setQuery] = useState({ q: '', page: 1 });
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let stale = false;
    setMessage('');
    api(`/customers?${new URLSearchParams(query)}`)
      .then((d) => !stale && setData(d))
      .catch((e) => !stale && setMessage(e.message));
    return () => { stale = true; };
  }, [query]);

  return (
    <>
      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); setQuery({ q: search, page: 1 }); }}>
        <input placeholder="Tìm tên, số điện thoại..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn primary">Tìm</button>
      </form>
      {message && <p className="bad">{message}</p>}
      {data && (
        <div className="panel scroll">
          <table>
            <thead>
              <tr><th>Khách</th><th>Điện thoại</th><th>Địa chỉ</th><th>Đơn</th><th>Hủy</th><th>Đã chi</th><th>Đơn gần nhất</th></tr>
            </thead>
            <tbody>
              {data.items.map((c) => (
                <tr key={c._id}>
                  <td>{c.name}</td>
                  <td><a href={`tel:${c._id}`}>{c._id}</a></td>
                  <td>{[c.address, c.ward, c.district, c.state].filter(Boolean).join(', ')}</td>
                  <td>{c.orders}</td>
                  <td>{c.cancelled}</td>
                  <td>{money(c.spent)}</td>
                  <td>{dateTime(c.lastOrderAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.items.length && <p className="muted">Chưa có khách hàng.</p>}
        </div>
      )}
      {data && <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={(page) => setQuery({ ...query, page })} />}
    </>
  );
}
