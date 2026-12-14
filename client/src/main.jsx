import { createRoot } from 'react-dom/client';
import './styles/font.css';
import App from './App.jsx';
import './styles.css';

const root = document.getElementById('root');
const render = () => createRoot(root).render(<App />);
// Trang sản phẩm có sẵn phần đầu trong HTML (server/src/shell.js): để trình duyệt vẽ nó ra
// (ảnh, tên, giá) rồi mới dựng React. Hẹn giờ dự phòng cho tab đang ẩn, khi đó rAF không chạy.
if (!root.firstChild) render();
else {
  let done = false;
  const once = () => { if (!done) { done = true; render(); } };
  const afterImage = () => requestAnimationFrame(() => setTimeout(once, 0));
  const img = root.querySelector('img');
  if (!img || img.complete) afterImage();
  else {
    img.addEventListener('load', afterImage, { once: true });
    img.addEventListener('error', afterImage, { once: true });
  }
  setTimeout(once, 2500);
}
