import { useEffect, useState } from 'react';
import { api, setOnExpired, canLeave, unsaved } from './api.js';
import { navigate, usePath } from '../router.js';
import Dashboard from './Dashboard.jsx';
import Orders from './Orders.jsx';
import Customers from './Customers.jsx';
import Products from './Products.jsx';
import Icon from './Icon.jsx';
import ProductEditor from './ProductEditor.jsx';
import './admin.css';

const TABS = [
  ['/admin', 'Tổng quan', 'home'],
  ['/admin/don-hang', 'Đơn hàng', 'orders'],
  ['/admin/khach-hang', 'Khách hàng', 'customers'],
  ['/admin/san-pham', 'Sản phẩm', 'products'],
  ['/admin/tai-khoan', 'Tài khoản', 'account'],
];

function Login({ onDone }) {
  const [form, setForm] = useState({ username: '', password: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await api('/login', { method: 'POST', body: form });
      onDone(await api('/me'));
    } catch (error) {
      setMessage(error.message);
      setBusy(false);
    }
  };
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  return (
    <div className="adm adm-center">
      <form className="panel login" onSubmit={submit}>
        <h1>KALAMITA Admin</h1>
        <label>Tên đăng nhập<input autoFocus autoComplete="username" required {...field('username')} /></label>
        <label>Mật khẩu<input type="password" autoComplete="current-password" required {...field('password')} /></label>
        {message && <p className="bad" role="alert">{message}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Đang đăng nhập...' : 'Đăng nhập'}</button>
      </form>
    </div>
  );
}

function Account() {
  const empty = { current: '', next: '', again: '' };
  const [form, setForm] = useState(empty);
  const [result, setResult] = useState({});

  const submit = async (e) => {
    e.preventDefault();
    if (form.next !== form.again) return setResult({ error: 'Hai lần nhập mật khẩu mới không khớp' });
    try {
      await api('/password', { method: 'POST', body: { current: form.current, next: form.next } });
      setForm(empty);
      return setResult({ ok: 'Đã đổi mật khẩu.' });
    } catch (error) {
      return setResult({ error: error.message });
    }
  };
  const field = (key) => ({ type: 'password', required: true, value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  return (
    <form className="panel login" onSubmit={submit}>
      <h2>Đổi mật khẩu</h2>
      <label>Mật khẩu hiện tại<input autoComplete="current-password" {...field('current')} /></label>
      <label>Mật khẩu mới (ít nhất 8 ký tự)<input autoComplete="new-password" minLength={8} {...field('next')} /></label>
      <label>Nhập lại mật khẩu mới<input autoComplete="new-password" minLength={8} {...field('again')} /></label>
      {result.error && <p className="bad" role="alert">{result.error}</p>}
      {result.ok && <p className="good" role="status">{result.ok}</p>}
      <button className="btn primary">Đổi mật khẩu</button>
    </form>
  );
}

function GoogleTag() {
  const [value, setValue] = useState(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/settings/google-tag').then((r) => setValue(r.value)).catch((err) => setError(err.message));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setDone('');
    setBusy(true);
    try {
      const r = await api('/settings/google-tag', { method: 'PUT', body: { value } });
      setValue(r.value);
      setDone(r.value ? 'Đã lưu mã chung' : 'Đã lưu: không gắn mã chung');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel login" onSubmit={submit}>
      <h1>Mã GTM chung</h1>
      <p className="hint">Chỉ gắn vào trang của sản phẩm chưa điền mã GTM riêng. Để trống và bấm Lưu nếu không dùng mã chung.</p>
      <label>
        <span>Mã (vd GTM-ABC1234, nhiều mã ngăn cách bằng dấu phẩy)</span>
        <input value={value ?? ''} disabled={value === null} onChange={(e) => setValue(e.target.value)} />
      </label>
      {error && <p className="bad" role="alert">{error}</p>}
      {done && <p className="good" role="status">{done}</p>}
      <button type="submit" className="btn primary" disabled={busy || value === null}>{busy ? 'Đang lưu...' : 'Lưu'}</button>
    </form>
  );
}

function AdsReportLink() {
  const [urls, setUrls] = useState('');
  const [result, setResult] = useState({});

  useEffect(() => {
    api('/settings/adsreport').then((d) => setUrls(d.urls)).catch((error) => setResult({ error: error.message }));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const d = await api('/settings/adsreport', { method: 'PUT', body: { urls } });
      setUrls(d.urls);
      setResult({ ok: d.urls ? 'Đã lưu. Đơn mới sẽ gửi sang AdsReport.' : 'Đã lưu. Không gửi đơn sang AdsReport.' });
    } catch (error) {
      setResult({ error: error.message });
    }
  };

  return (
    <form className="panel login" onSubmit={submit}>
      <h2>Link API AdsReport</h2>
      <p className="hint">Dán link lấy ở tab "Đơn hàng" của AdsReport. Mỗi đơn đặt thành công sẽ gửi sang đây (kèm ID chiến dịch, nhóm, quảng cáo) song song với Sandbox. Để trống để tắt. Nhiều link thì mỗi dòng một link.</p>
      <label>Link API<textarea rows={3} placeholder="https://.../api/orders/ingest/..." value={urls} onChange={(e) => setUrls(e.target.value)} /></label>
      {result.error && <p className="bad" role="alert">{result.error}</p>}
      {result.ok && <p className="good" role="status">{result.ok}</p>}
      <button className="btn primary">Lưu</button>
    </form>
  );
}

export default function Admin() {
  const path = usePath().replace(/\/$/, '');
  const [me, setMe] = useState(undefined); // undefined: đang kiểm tra, null: chưa đăng nhập
  const [problem, setProblem] = useState('');

  useEffect(() => {
    document.title = 'Quản trị | Kalamita';
    document.body.classList.add('admin-body');
    setOnExpired(() => setMe(null));
    api('/me').then(setMe).catch((error) => {
      if (error.status !== 401) setProblem(error.message);
      setMe(null);
    });
    const warn = (e) => unsaved.value && e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.body.classList.remove('admin-body');
    };
  }, []);

  if (me === undefined) return <p className="page-note">Đang tải...</p>;
  if (!me) {
    return (
      <>
        {problem && <p className="adm-problem">{problem}</p>}
        <Login onDone={setMe} />
      </>
    );
  }

  const go = (to) => {
    if (!canLeave()) return;
    unsaved.value = false;
    navigate(to);
  };
  const logout = async () => {
    if (!canLeave()) return;
    unsaved.value = false;
    await api('/logout', { method: 'POST' }).catch(() => {});
    setMe(null);
  };
  const slug = path.match(/^\/admin\/san-pham\/([^/]+)$/)?.[1];
  const active = slug ? '/admin/san-pham' : TABS.find(([to]) => to === path)?.[0] ?? '/admin';

  return (
    <div className="adm">
      <header className="adm-top">
        <button type="button" className="adm-brand" onClick={() => go('/admin')}>
          <span>K</span>
          <b>KALAMITA<small>Trang quản trị</small></b>
        </button>
        <nav>
          {TABS.map(([to, label, icon]) => (
            <button type="button" key={to} className={to === active ? 'on' : ''} aria-current={to === active ? 'page' : undefined} onClick={() => go(to)}>
              <Icon name={icon} />
              {label}
            </button>
          ))}
        </nav>
        <span className="adm-user">
          <a className="adm-act" href="/" target="_blank" rel="noreferrer" aria-label="Xem web" title="Xem web">
            <Icon name="external" />
            <em>Xem web</em>
          </a>
          <span className="adm-me">
            <i>{me.username.slice(0, 1)}</i>
            <b>{me.username}</b>
          </span>
          <button type="button" className="adm-act" onClick={logout} aria-label="Đăng xuất" title="Đăng xuất">
            <Icon name="logout" />
            <em>Đăng xuất</em>
          </button>
        </span>
      </header>
      <main className="adm-main">
        {slug ? <ProductEditor key={slug} slug={slug} go={go} />
          : active === '/admin/don-hang' ? <Orders me={me} />
          : active === '/admin/khach-hang' ? <Customers />
          : active === '/admin/san-pham' ? <Products go={go} />
          : active === '/admin/tai-khoan' ? <><GoogleTag /><AdsReportLink /><Account /></>
          : <Dashboard go={go} />}
      </main>
    </div>
  );
}
