import { useId, useState } from 'react';
import { uploadImage, uploadVideo } from './api.js';
import Media from '../components/Media.jsx';

export function Text({ label, value, onChange, area, type = 'text', ...rest }) {
  const Tag = area ? 'textarea' : 'input';
  return (
    <label className="f">
      {label}
      <Tag {...(area ? { rows: 3 } : { type })} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
    </label>
  );
}

export const Num = ({ onChange, ...props }) => (
  <Text {...props} type="number" min="0" onChange={(v) => onChange(v === '' ? '' : Number(v))} />
);

export const Check = ({ label, value, onChange }) => (
  <label className="check">
    <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} /> {label}
  </label>
);

// Ô chọn ảnh/video: tải file lên hoặc dán đường dẫn / link YouTube
export function MediaInput({ label, value, onChange, imageOnly }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const id = useId();

  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      onChange(file.type.startsWith('video/') ? await uploadVideo(file) : await uploadImage(file));
    } catch (error) {
      setMessage(error.message);
    }
    setBusy(false);
  };

  return (
    <div className="f media-input">
      <label htmlFor={id}>{label}</label>
      <div className="media-row">
        <div className="thumb">{value ? <Media src={value} /> : <span>Trống</span>}</div>
        <div>
          <input id={id} value={value ?? ''} placeholder={imageOnly ? 'Tải ảnh lên bằng nút bên dưới' : 'Tải file lên hoặc dán link YouTube'} onChange={(e) => onChange(e.target.value)} />
          <div className="toolbar">
            <label className="btn">
              {busy ? 'Đang tải lên và nén...' : imageOnly ? 'Tải ảnh' : 'Tải ảnh / video'}
              <input type="file" hidden disabled={busy} accept={imageOnly ? 'image/*' : 'image/*,video/mp4,video/webm'} onChange={pick} />
            </label>
            {value && <button type="button" className="btn" onClick={() => onChange('')}>Bỏ</button>}
          </div>
          {message && <p className="bad" role="alert">{message}</p>}
        </div>
      </div>
    </div>
  );
}

// Tên ngắn của một dòng, để nhận ra khi đang thu gọn
const nameOf = (item) => item.title || item.name || item.label || item.caption || item.note || item.text || (item.qty ? `Gói ${item.qty}` : '');

// Danh sách thêm / bớt / đổi thứ tự. Mỗi lần mở một dòng.
export function List({ title, items, onChange, blank, max = 30, addLabel = 'Thêm dòng', children }) {
  // Cập nhật theo danh sách mới nhất: tải file xong muộn không ghi đè các ô vừa sửa
  const set = (i, changes) => onChange((latest) => latest.map((item, j) => (j === i ? { ...item, ...changes } : item)));
  const [open, setOpen] = useState(items.length === 1 ? 0 : -1);
  const move = (i, step) => {
    setOpen((o) => (o === i ? i + step : o === i + step ? i : o));
    const next = [...items];
    [next[i], next[i + step]] = [next[i + step], next[i]];
    onChange(next);
  };
  return (
    <div className="list">
      {title && <h3>{title}</h3>}
      {items.map((item, i) => (
        <div key={i} className={`list-item${open === i ? ' open' : ''}`}>
          <div className="list-tools">
            <button type="button" className="list-head" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              <span className="mark">{open === i ? '▾' : '▸'}</span>
              {(item.src || item.image || item.avatar) && <span className="mini"><Media src={item.src || item.image || item.avatar} /></span>}
              <span className="name">{i + 1}. {nameOf(item) || <em>Chưa có nội dung</em>}</span>
            </button>
            <button type="button" aria-label="Đưa lên" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
            <button type="button" aria-label="Đưa xuống" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
            <button type="button" aria-label="Xóa dòng" onClick={() => {
              if (!window.confirm('Xóa dòng này?')) return;
              setOpen((o) => (o === i ? -1 : o > i ? o - 1 : o));
              onChange(items.filter((_, j) => j !== i));
            }}>✕</button>
          </div>
          <div className="fields" hidden={open !== i}>{children(item, (changes) => set(i, changes))}</div>
        </div>
      ))}
      <button type="button" className="btn add" disabled={items.length >= max} onClick={() => { setOpen(items.length); onChange([...items, { ...blank }]); }}>+ {addLabel}</button>
    </div>
  );
}
