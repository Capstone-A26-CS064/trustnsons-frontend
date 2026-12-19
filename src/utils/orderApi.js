import { api } from './api';

export const STATUS_FROM_API = {
    PENDING: 'Menunggu Ongkir',
    WAITING_PAYMENT: 'Menunggu Bayar',
    CONFIRMED: 'Diproses',
    SHIPPED: 'Dikirim',
    COMPLETED: 'Selesai',
    CANCELLED: 'Dibatalkan',
};

export const STATUS_TO_API = {
    'Menunggu Ongkir': 'PENDING',
    'Menunggu Bayar': 'WAITING_PAYMENT',
    Diproses: 'CONFIRMED',
    Dikirim: 'SHIPPED',
    Selesai: 'COMPLETED',
    Dibatalkan: 'CANCELLED',
};

const formatDateId = (isoDate) => {
    const dt = isoDate ? new Date(isoDate) : new Date();
    if (Number.isNaN(dt.getTime())) return '-';
    return dt.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

export const fromApiOrder = (o) => {
    const rawStatus = o.status || 'PENDING';
    const paymentStatus =
        o.payment_status ||
        (['CONFIRMED', 'SHIPPED', 'COMPLETED'].includes(rawStatus)
            ? 'Lunas'
            : rawStatus === 'CANCELLED'
                ? 'Dibatalkan'
                : 'Menunggu');

    return {
        dbId: o.id,
        id: o.order_code || `#TNS-${o.id}`,
        userId: o.customer_user_id || '',
        createdAt: o.created_at || new Date().toISOString(),
        date: formatDateId(o.created_at),
        source: o.source || 'Website',
        rawStatus,
        status: STATUS_FROM_API[rawStatus] || 'Menunggu Ongkir',
        paymentMethod: o.payment_method || 'Transfer Bank',
        paymentStatus,
        courier: o.courier || '',
        trackingNumber: o.tracking_number || '',
        shippingCost:
            o.shipping_cost !== undefined && o.shipping_cost !== null
                ? Number(o.shipping_cost)
                : null,
        customer: {
            name: o.customer_name || '',
            phone: o.customer_phone || '',
            address: o.shipping_address || '',
            mapsUrl: o.maps_url || '',
            notes: o.notes || '',
        },
        items: (o.items || []).map((it) => ({
            id: String(it.product_id || it.product_variant_id || ''),
            variantId: it.product_variant_id || null,
            name: it.product_name || 'Produk T&S',
            batchName: it.batch_name || 'Batch 1',
            color: it.color || '',
            category: it.category || '',
            image: it.original_image_url || '',
            size: it.size || '',
            qty: Number(it.quantity) || 0,
            price: Number(it.unit_price) || 0,
        })),
    };
};

export const fetchAdminOrdersApi = async () => {
    const { data } = await api.get('/orders');
    return (data.data || []).map(fromApiOrder);
};

export const fetchOrdersByCodesApi = async (codes = []) => {
    const clean = codes.map((c) => String(c || '').trim().replace(/^#/, '')).filter(Boolean);
    if (clean.length === 0) return [];
    const { data } = await api.get('/orders/lookup', {
        params: { codes: clean.join(',') },
    });
    return (data.data || []).map(fromApiOrder);
};

export const createOrderApi = async (payload) => {
    const { data } = await api.post('/orders', payload);
    const result = data.data;
    return {
        order: fromApiOrder(result.order),
        whatsapp: result.whatsapp,
    };
};

export const updateOrderApi = async (dbId, updates) => {
    const body = {};
    if (updates.courier !== undefined) body.courier = updates.courier;
    if (updates.shippingCost !== undefined) body.shipping_cost = updates.shippingCost;
    if (updates.trackingNumber !== undefined) body.tracking_number = updates.trackingNumber;
    if (updates.paymentStatus !== undefined) body.payment_status = updates.paymentStatus;
    if (updates.status !== undefined) {
        body.status = STATUS_TO_API[updates.status] || updates.status;
    }

    const { data } = await api.patch(`/orders/${dbId}`, body);
    return fromApiOrder(data.data);
};

export const confirmOrderApi = async (dbId) => {
    const { data } = await api.patch(`/orders/${dbId}/confirm`);
    return fromApiOrder(data.data.order);
};

const mapSizeStat = (item) => ({
    size: item.size,
    quantity: Number(item.quantity) || 0,
    pct: Number(item.pct) || 0,
    totalBooking: Number(item.total_booking ?? item.quantity) || 0,
    belumDiambil: Number(item.belum_diambil) || 0,
    pctBelumDiambil: Number(item.pct_belum_diambil) || 0,
});

export const fetchBatchDashboardApi = async (
    {
        periodMode = 'batch',
        batch = 'Semua Batch',
        month = 'Semua Bulan',
        sizes = null,
        colors = null,
    } = {},
    { signal } = {}
) => {
    const params = {
        period_mode: periodMode === 'month' ? 'month' : 'batch',
        batch: batch || 'Semua Batch',
        month: month || 'Semua Bulan',
    };
    if (Array.isArray(sizes)) {
        params.sizes = sizes.join(',');
    }
    if (Array.isArray(colors)) {
        params.colors = colors.join(',');
    }

    const { data } = await api.get('/orders/dashboard', { params, signal });
    const raw = data?.data || {};
    const kpisRaw = raw.kpis || {};
    const heatmapRaw = raw.heatmap || {};
    const matrix = heatmapRaw.matrix || {};

    return {
        periodMode: raw.period_mode === 'month' ? 'month' : 'batch',
        effectiveBatch: raw.selected_batch || 'Semua Batch',
        effectiveMonth: raw.selected_month || 'Semua Bulan',
        effectiveMonthLabel: raw.selected_month_label || 'Semua Bulan',
        batchesSorted: Array.isArray(raw.batches) ? raw.batches : [],
        monthsSorted: Array.isArray(raw.months) ? raw.months : [],
        availableSizes: Array.isArray(raw.available_sizes) ? raw.available_sizes : [],
        availableColors: Array.isArray(raw.available_colors) ? raw.available_colors : [],
        totalSalesRows: Number(kpisRaw.total_rows ?? 0),
        kpis: {
            totalRevenue: Number(kpisRaw.total_revenue) || 0,
            totalPcs: Number(kpisRaw.total_pcs) || 0,
            uniqueCustomers: Number(kpisRaw.unique_customers) || 0,
            avgPrice: Number(kpisRaw.avg_price) || 0,
            prevBatchName: kpisRaw.prev_period ?? kpisRaw.prev_batch ?? null,
            prevPeriodName: kpisRaw.prev_period ?? kpisRaw.prev_batch ?? null,
            revDelta:
                kpisRaw.revenue_delta !== undefined && kpisRaw.revenue_delta !== null
                    ? Number(kpisRaw.revenue_delta)
                    : null,
            pcsDelta:
                kpisRaw.pcs_delta !== undefined && kpisRaw.pcs_delta !== null
                    ? Number(kpisRaw.pcs_delta)
                    : null,
        },
        sizeDistribution: (raw.size_distribution || []).map(mapSizeStat),
        top1Size: raw.top1_size ? mapSizeStat(raw.top1_size) : null,
        top2Size: raw.top2_size ? mapSizeStat(raw.top2_size) : null,
        sizeGapPct:
            raw.size_gap_pct !== undefined && raw.size_gap_pct !== null
                ? Number(raw.size_gap_pct)
                : null,
        pickupSummary: (raw.pickup_summary || []).map(mapSizeStat),
        colorDistribution: (raw.color_distribution || []).map((c) => ({
            color: c.color,
            quantity: Number(c.quantity) || 0,
            pct: Number(c.pct) || 0,
        })),
        topValidColor: raw.top_valid_color
            ? {
                  color: raw.top_valid_color.color,
                  quantity: Number(raw.top_valid_color.quantity) || 0,
                  pct: Number(raw.top_valid_color.pct) || 0,
              }
            : null,
        combinations: (raw.combinations || []).map((c) => ({
            size: c.size,
            color: c.color,
            quantity: Number(c.quantity) || 0,
            revenue: Number(c.revenue) || 0,
            pct: Number(c.pct) || 0,
        })),
        minComboQty:
            raw.min_combo_qty !== undefined && raw.min_combo_qty !== null
                ? Number(raw.min_combo_qty)
                : null,
        hasEnoughComboVariation: Boolean(raw.has_enough_combo_variation),
        lowestCombos: (raw.lowest_combos || []).map((c) => ({
            size: c.size,
            color: c.color,
            quantity: Number(c.quantity) || 0,
            revenue: Number(c.revenue) || 0,
            pct: Number(c.pct) || 0,
        })),
        heatmap: {
            sizes: Array.isArray(heatmapRaw.sizes) ? heatmapRaw.sizes : [],
            colors: Array.isArray(heatmapRaw.colors) ? heatmapRaw.colors : [],
            maxVal: Number(heatmapRaw.max_val) || 0,
            matrix,
            getValue: (size, color) => Number(matrix?.[size]?.[color] ?? 0),
        },
        batchSummary: (raw.batch_summary || []).map((b) => ({
            batch: b.batch,
            label: b.label || b.batch,
            totalPcs: Number(b.total_pcs) || 0,
            totalRevenue: Number(b.total_revenue) || 0,
            uniqueBuyers: Number(b.unique_buyers) || 0,
            topSize: b.top_size || '-',
        })),
        monthlySummary: (raw.monthly_summary || []).map((m) => ({
            monthKey: m.month_key,
            monthLabel: m.month_label || m.month_key,
            label: m.label || m.month_label || m.month_key,
            totalPcs: Number(m.total_pcs) || 0,
            totalRevenue: Number(m.total_revenue) || 0,
            uniqueBuyers: Number(m.unique_buyers) || 0,
            topSize: m.top_size || '-',
        })),
        filteredRows: (raw.transactions || []).map((r) => ({
            orderId: r.order_id || r.order_code || '-',
            orderCode: r.order_code || r.order_id || '-',
            createdAt: r.created_at || '',
            date: r.date || '-',
            monthKey: r.month_key || '',
            monthLabel: r.month_label || '-',
            customerName: r.customer_name || 'Pelanggan',
            source: r.source || 'Website',
            orderStatus: r.order_status || '-',
            pickupStatus: r.pickup_status || '-',
            isUnpicked: Boolean(r.is_unpicked),
            productName: r.product_name || 'Produk T&S',
            batch: r.batch || 'Batch 1',
            size: r.size || '-',
            color: r.color || 'Unknown',
            quantity: Number(r.quantity) || 0,
            unitPrice: Number(r.unit_price) || 0,
            totalPrice: Number(r.total_price) || 0,
        })),
        meta: raw.meta || null,
    };
};
