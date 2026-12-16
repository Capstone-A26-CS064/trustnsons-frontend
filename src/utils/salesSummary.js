export const DEFAULT_BUSINESS_TZ =
  import.meta.env.VITE_BUSINESS_TZ || 'Asia/Makassar';

const PAID_STATUSES = new Set(['CONFIRMED', 'SHIPPED', 'COMPLETED']);

export const dayKey = (dateInput, tz = DEFAULT_BUSINESS_TZ) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(dateInput));

export const hhmm = (dateInput, tz = DEFAULT_BUSINESS_TZ) => {
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(parsed);
};

// Keputusan bisnis: hanya menghitung pesanan berstatus lunas/terkonfirmasi
// (CONFIRMED, SHIPPED, COMPLETED) dan mengecualikan pesanan dibatalkan/belum lunas.
export const isPaidOrder = (order) =>
  order?.rawStatus !== 'CANCELLED' &&
  (PAID_STATUSES.has(order?.rawStatus) || order?.paymentStatus === 'Lunas');

export const mapOrderToTransactionRows = (order, tz = DEFAULT_BUSINESS_TZ) =>
  (order?.items || [])
    .filter((item) => Number(item?.qty) > 0 && String(item?.name || '').trim())
    .map((item) => ({
      order_id: String(order.id),
      time: hhmm(order.createdAt, tz),
      product: String(item.name).trim(),
      variant:
        [item.size, item.color]
          .map((part) => String(part || '').trim())
          .filter(Boolean)
          .join(' / ') || null,
      qty: Math.max(1, Math.trunc(Number(item.qty))),
      unit_price: Math.max(0, Math.round(Number(item.price ?? 0))),
      channel: String(order?.source || 'Website').trim() || 'Website',
    }));

export const buildSalesPayload = (orders = [], tz = DEFAULT_BUSINESS_TZ) => {
  const today = dayKey(new Date(), tz);
  const yesterday = dayKey(new Date(Date.now() - 24 * 60 * 60 * 1000), tz);

  const validOrders = (Array.isArray(orders) ? orders : []).filter(isPaidOrder);
  const todayOrders = validOrders.filter((o) => dayKey(o.createdAt, tz) === today);
  const prevOrders = validOrders.filter((o) => dayKey(o.createdAt, tz) === yesterday);

  const transactions = todayOrders.flatMap((o) => mapOrderToTransactionRows(o, tz));
  const prevTransactions = prevOrders.flatMap((o) => mapOrderToTransactionRows(o, tz));
  const prevRevenue = prevTransactions.reduce(
    (sum, row) => sum + row.qty * row.unit_price,
    0
  );

  return {
    date: today,
    transactions,
    ...(prevOrders.length
      ? {
          previous_day: {
            revenue: prevRevenue,
            orders: prevOrders.length,
          },
        }
      : {}),
  };
};
