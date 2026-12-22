// Ghi nhận chuyển đổi Google Ads khi đặt hàng thành công.
// Mã chuyển đổi (send_to, dạng AW-123456789/AbCdEfGh) nhập riêng cho từng sản phẩm trong admin,
// nên thêm SKU mới không phải sửa code.
export function trackAdsConversion(sendTo, { value, transactionId } = {}) {
  try {
    const match = /^(AW-\d+)\/[\w-]+$/.exec(String(sendTo || '').trim());
    if (!match) return;
    const accountId = match[1];

    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function gtag() { window.dataLayer.push(arguments); };
    }
    // Nạp gtag.js cho tài khoản này một lần (nếu thẻ GTM chưa có sẵn)
    window.__adsLoaded = window.__adsLoaded || {};
    if (!window.__adsLoaded[accountId]) {
      window.__adsLoaded[accountId] = true;
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${accountId}`;
      document.head.appendChild(script);
      window.gtag('js', new Date());
      window.gtag('config', accountId);
    }
    window.gtag('event', 'conversion', {
      send_to: sendTo.trim(),
      value: Number(value) || 0,
      currency: 'VND',
      transaction_id: String(transactionId ?? ''),
    });
  } catch { /* lỗi theo dõi không được làm hỏng đơn hàng */ }
}
