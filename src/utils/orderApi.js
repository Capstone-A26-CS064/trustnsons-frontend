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
