// Tính số liệu thống kê cho trang quản trị. Hàm thuần, không đụng database.
export const STATUSES = ['new', 'confirmed', 'shipping', 'done', 'cancelled'];

const DAY = 86400000;
const VN_OFFSET = 7 * 3600000; // Việt Nam không đổi giờ theo mùa

const dayNumber = (date) => Math.floor((new Date(date).getTime() + VN_OFFSET) / DAY);
const dayKey = (n) => new Date(n * DAY).toISOString().slice(0, 10);

// Thời điểm bắt đầu (giờ Việt Nam) của khoảng cần đọc, gồm cả kỳ trước để so sánh
export const sinceDate = (days, now = new Date()) =>
  days ? new Date((dayNumber(now) - days * 2 + 1) * DAY - VN_OFFSET) : null;

const sum = (list, pick) => list.reduce((total, item) => total + (pick(item) || 0), 0);

function totalsOf(orders) {
  const valid = orders.filter((o) => o.status !== 'cancelled');
  const revenue = sum(valid, (o) => o.total);
  const withAddon = valid.filter((o) => o.addons?.length);
  return {
    orders: orders.length,
    revenue,
    doneRevenue: sum(valid.filter((o) => o.status === 'done'), (o) => o.total),
    avgOrder: valid.length ? Math.round(revenue / valid.length) : 0,
    pairs: sum(valid, (o) => o.quantity),
    customers: new Set(valid.map((o) => o.phone)).size,
    pending: orders.filter((o) => (o.status ?? 'new') === 'new').length,
    cancelled: orders.length - valid.length,
    cancelRate: orders.length ? (orders.length - valid.length) / orders.length : 0,
    addonOrders: withAddon.length,
    addonRate: valid.length ? withAddon.length / valid.length : 0,
    addonRevenue: sum(withAddon, (o) => o.addonTotal),
  };
}

function countBy(orders, pick) {
  const map = new Map();
  for (const order of orders) {
    const key = pick(order);
    if (key === undefined || key === null || key === '') continue;
    const row = map.get(key) ?? { label: key, orders: 0, revenue: 0 };
    row.orders += 1;
    row.revenue += order.total || 0;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.orders - a.orders || b.revenue - a.revenue);
}

// days = 0 nghĩa là toàn bộ thời gian
export function computeStats(orders, days, now = new Date()) {
  const today = dayNumber(now);
  const first = days
    ? today - days + 1
    : orders.reduce((min, o) => Math.min(min, dayNumber(o.createdAt)), today);
  const current = orders.filter((o) => dayNumber(o.createdAt) >= first);
  const previous = days
    ? orders.filter((o) => {
        const d = dayNumber(o.createdAt);
        return d < first && d >= first - days;
      })
    : null;
  const valid = current.filter((o) => o.status !== 'cancelled');

  // Biểu đồ theo ngày: lấp đủ cả ngày không có đơn, tối đa 366 cột
  const start = Math.max(first, today - 365);
  const byDay = Array.from({ length: today - start + 1 }, (_, i) => ({ date: dayKey(start + i), orders: 0, revenue: 0 }));
  const byHour = Array.from({ length: 24 }, (_, hour) => ({ label: hour, orders: 0 }));
  for (const order of current) {
    const row = byDay[dayNumber(order.createdAt) - start];
    if (row) {
      row.orders += 1;
      if (order.status !== 'cancelled') row.revenue += order.total || 0;
    }
    byHour[new Date(new Date(order.createdAt).getTime() + VN_OFFSET).getUTCHours()].orders += 1;
  }

  const provinces = countBy(valid, (o) => o.state || 'Chưa rõ');
  const rest = provinces.slice(7);

  return {
    days,
    totals: totalsOf(current),
    previous: previous && totalsOf(previous),
    byDay,
    byHour,
    byStatus: STATUSES.map((id) => ({ id, orders: current.filter((o) => (o.status ?? 'new') === id).length })),
    byProduct: countBy(valid, (o) => o.productName || 'Đơn cũ'),
    byColor: countBy(valid, (o) => o.color),
    bySize: countBy(valid, (o) => o.size)
      .sort((a, b) => String(a.label).localeCompare(String(b.label), 'vi', { numeric: true })),
    byQuantity: countBy(valid, (o) => o.quantity).sort((a, b) => a.label - b.label),
    byProvince: rest.length
      ? [...provinces.slice(0, 7), { label: 'Tỉnh khác', orders: sum(rest, (r) => r.orders), revenue: sum(rest, (r) => r.revenue) }]
      : provinces,
  };
}
