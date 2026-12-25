// Lưu mã quảng cáo (campaign_id, adset_id, ad_id, utm_*...) lấy từ đường dẫn khi khách bấm vào quảng cáo,
// để còn gửi kèm khi đặt đơn dù khách đã chuyển sang trang khác trong lúc xem.
export const TRACKING_KEYS = [
  'campaign_id', 'adset_id', 'ad_id',
  'utm_id', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid',
  // Google Ads tự gắn vào link: bấm quảng cáo Google phải ghi đè mã Facebook đã lưu trước đó
  'gclid', 'gbraid', 'wbraid', 'gad_source', 'gad_campaignid',
];
const STORE = 'ad_tracking';
const LANDING = 'ad_landing';

export function captureTracking() {
  try {
    const params = new URLSearchParams(window.location.search);
    const found = {};
    for (const key of TRACKING_KEYS) {
      const value = params.get(key);
      if (value) found[key] = value.slice(0, 200);
    }
    // Có mã mới thì ghi đè; không có thì giữ mã đã lưu từ lần bấm quảng cáo trước.
    // Đổi sản phẩm là tải lại trang với đúng các mã cũ: không tính là lần bấm quảng cáo mới.
    const codes = JSON.stringify(found);
    const isAd = Object.keys(found).length > 0 && codes !== sessionStorage.getItem(STORE);
    if (isAd) sessionStorage.setItem(STORE, codes);
    // Link khách vào: link quảng cáo bấm gần nhất (khớp với các mã ở trên),
    // khách không đến từ quảng cáo thì là trang đầu tiên họ mở. Trang quản trị không tính.
    const isAdmin = window.location.pathname.startsWith('/admin');
    if (!isAdmin && (isAd || !sessionStorage.getItem(LANDING))) {
      sessionStorage.setItem(LANDING, window.location.href.slice(0, 1000));
    }
  } catch { /* trình duyệt chặn lưu trữ thì bỏ qua */ }
}

export function getTracking() {
  try {
    const landing = sessionStorage.getItem(LANDING);
    return { ...(JSON.parse(sessionStorage.getItem(STORE)) ?? {}), ...(landing && { landing_url: landing }) };
  } catch {
    return {};
  }
}

captureTracking();
