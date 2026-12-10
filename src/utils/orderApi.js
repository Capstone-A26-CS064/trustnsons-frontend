import { api } from './api';

const MY_ORDERS_KEY = 'tns_my_orders';

const statusLabel = (o) => {
    if (o.status === 'PENDING') {
        return o.shipping_cost === null ? 'Menunggu Ongkir' : 'Menunggu Bayar';
    }
    return {
        CONFIRMED: 'Diproses',
        SHIPPED: 'Dikirim',
        COMPLETED: 'Selesai',
        CANCELLED: 'Dibatalkan',
    }[o.status];
};

const paymentLabel = (status) => {
    if (status === 'CANCELLED') return 'Dibatalkan';
    return status === 'PENDING' ? 'Menunggu' : 'Lunas';
};

// Bentuk data dari backend -> bentuk yang dipakai komponen
const fromApi = (o) => ({
    id: o.order_code,
    dbId: o.id,
    date: new Date(o.created_at).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }),
    source: o.source,
    status: statusLabel(o),
    paymentStatus: paymentLabel(o.status),
    paymentMethod: o.payment_method || '',
    courier: o.courier || '',
    trackingNumber: o.tracking_number || '',
    shippingCost: o.shipping_cost,
    customer: {
        name: o.customer_name,
        phone: o.customer_phone,
        address: o.shipping_address,
        mapsUrl: o.maps_url || '',
        notes: o.notes || '',
    },
    items: o.items.map((item) => ({
        id: String(item.product_id),
        name: item.product_name,
        size: item.size,
        qty: item.quantity,
        price: item.unit_price,
    })),
});

const readRefs = () => {
    try {
        return JSON.parse(localStorage.getItem(MY_ORDERS_KEY)) || [];
    } catch {
        return [];
    }
};

export const fetchOrders = async () => {
    const { data } = await api.get('/orders');
    return data.data.map(fromApi);
};

// Browser hanya menyimpan kode + nomor HP; isi pesanan selalu dari server
export const fetchMyOrders = async (userId) => {
    const refs = readRefs().filter((ref) => ref.userId === userId);
    const results = await Promise.all(
        refs.map(async ({ code, phone }) => {
            try {
                const { data } = await api.post('/orders/track', { order_code: code, phone });
                return fromApi(data.data);
            } catch (error) {
                if (error.response?.status === 404) return null;
                throw error;
            }
        })
    );
    return results.filter(Boolean);
};

export const createOrderApi = async (body, userId) => {
    const { data } = await api.post('/orders', body);
    const code = data.data.order.order_code;
    const ref = { code, phone: body.customer_phone, userId };
    localStorage.setItem(MY_ORDERS_KEY, JSON.stringify([ref, ...readRefs()]));
    return { id: code };
};

export const createManualOrderApi = (body) => api.post('/orders/manual', body);
export const updateOrderApi = (id, body) => api.patch(`/orders/${id}`, body);
export const confirmOrderApi = (id) => api.patch(`/orders/${id}/confirm`);
