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
export function List({ title, items, onChange, blank, max = 30, addLabel = 'Thêm dòng', bulk, children }) {
  // bulk = tên trường chứa ảnh/video (vd 'src'): thêm nút chọn nhiều file một lúc, mỗi file thành một dòng mới
  const bulkId = useId();
  const [bulkState, setBulkState] = useState({ busy: false, text: '' });
  const pickMany = async (e) => {
    const files = [...e.target.files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    e.target.value = '';
    const room = max - items.length;
    if (!files.length || room <= 0) return;
    const chosen = files.slice(0, room);
    const failed = [];
    for (let n = 0; n < chosen.length; n += 1) {
      setBulkState({ busy: true, text: `Đang tải ${n + 1}/${chosen.length}: ${chosen[n].name}` });
      try {
        const url = chosen[n].type.startsWith('video/') ? await uploadVideo(chosen[n]) : await uploadImage(chosen[n]);
        onChange((latest) => [...latest, { ...blank, [bulk]: url }]);
      } catch (error) {
        failed.push(`${chosen[n].name} (${error.message})`);
      }
    }
    const skipped = files.length - chosen.length;
    const notes = [];
    if (failed.length) notes.push(`Không tải được: ${failed.join('; ')}`);
    if (skipped) notes.push(`Bỏ qua ${skipped} file vì quá số lượng tối đa ${max}`);
    setBulkState({ busy: false, text: notes.join('. ') || `Đã thêm ${chosen.length - failed.length} file` });
  };
  // Cập nhật theo danh sách mới nhất: tải file xong muộn không ghi đè các ô vừa sửa
  const set = (i, changes) => onChange((latest) => latest.map((item, j) => (j === i ? { ...item, ...changes } : item)));
  const [open, setOpen] = useState(items.length === 1 ? 0 : -1);
  const move = (i, step) => {
    setOpen((o) => (o === i ? i + step : o === i + step ? i : o));
    const next = [...items];
    [next[i], next[i + step]] = [next[i + step], next[i]];
    onChange(next);
  };
  // Kéo thả: nắm tay cầm ⠿ rồi kéo dòng tới vị trí mới
  const [drag, setDrag] = useState({ from: -1, over: -1 });
  const drop = (to) => {
    const from = drag.from;
    setDrag({ from: -1, over: -1 });
    if (from < 0 || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setOpen((o) => (o === from ? to : from < to && o > from && o <= to ? o - 1 : from > to && o >= to && o < from ? o + 1 : o));
    onChange(next);
  };
  return (
    <div className="list">
      {title && <h3>{title}</h3>}
      {items.map((item, i) => (
        <div
          key={i}
          className={`list-item${open === i ? ' open' : ''}${drag.from === i ? ' dragging' : ''}${drag.over === i && drag.from !== i ? ' dragover' : ''}`}
          onDragOver={(e) => { if (drag.from >= 0) { e.preventDefault(); if (drag.over !== i) setDrag((d) => ({ ...d, over: i })); } }}
          onDrop={(e) => { e.preventDefault(); drop(i); }}
        >
          <div className="list-tools">
            {items.length > 1 && (
              <span
                className="grip"
                role="img"
                aria-label="Kéo để đổi vị trí"
                title="Kéo để đổi vị trí"
                draggable
                onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); setDrag({ from: i, over: i }); }}
                onDragEnd={() => setDrag({ from: -1, over: -1 })}
              >⠿</span>
            )}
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
      <div className="toolbar">
        <button type="button" className="btn add" disabled={items.length >= max} onClick={() => { setOpen(items.length); onChange([...items, { ...blank }]); }}>+ {addLabel}</button>
        {bulk && (
          <label className="btn add">
            {bulkState.busy ? 'Đang tải lên...' : '+ Tải nhiều ảnh/video cùng lúc'}
            <input id={bulkId} type="file" multiple hidden disabled={bulkState.busy || items.length >= max} accept="image/*,video/mp4,video/webm" onChange={pickMany} />
          </label>
        )}
      </div>
      {bulkState.text && <p className={bulkState.busy ? 'hint' : 'bad'} role="status">{bulkState.text}</p>}
    </div>
  );
}
