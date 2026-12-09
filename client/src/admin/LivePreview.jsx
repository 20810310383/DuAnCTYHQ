import { useCallback, useEffect, useRef, useState } from 'react';

// Khung xem trước bên phải: iframe cỡ điện thoại, hiển thị đúng như trang web
export default function LivePreview({ product, part }) {
  const frame = useRef(null);
  const [ready, setReady] = useState(0);

  const post = useCallback((message) => {
    frame.current?.contentWindow?.postMessage(message, window.location.origin);
  }, []);

  useEffect(() => {
    const receive = (e) => {
      if (e.origin === window.location.origin && e.source === frame.current?.contentWindow && e.data?.type === 'preview-ready') {
        setReady((n) => n + 1);
      }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);

  useEffect(() => {
    if (ready) post({ type: 'preview-draft', product });
  }, [ready, product, post]);

  useEffect(() => {
    if (ready && part) post({ type: 'preview-focus', ...part });
  }, [ready, part, post]);

  return (
    <aside className="live-pane">
      <div className="live-head">
        <b>Xem trước trên web</b>
        <span>{part ? `Đang sửa: ${part.label}` : 'Bấm vào ô nhập để biết nó nằm ở đâu'}</span>
      </div>
      <iframe ref={frame} className="live-frame" src="/xem-truoc" title="Xem trước trang sản phẩm" />
    </aside>
  );
}
