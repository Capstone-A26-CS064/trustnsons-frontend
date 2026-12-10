import { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_PRODUCTS } from '../data/mockData';

const OrderContext = createContext();

const PRODUCTS_STORAGE_KEY = 'tns_products_v2';

const getProdImg = (id) =>
    INITIAL_PRODUCTS.find((p) => p.id === id)?.image || '';

const DEFAULT_ORDERS = [
    {
        id: '#TNS-001',
        userId: '',
        date: '28 Nov 2026',
        source: 'Website',
        status: 'Diproses',
        paymentMethod: 'Transfer Bank',
        paymentStatus: 'Lunas',
        courier: 'J&T Express',
        trackingNumber: '',
        shippingCost: 15000,
        customer: {
            name: 'Raka Pratama',
            phone: '081234567801',
            address: 'Jl. Sudirman No. 123, Kebayoran Baru, Jakarta Selatan',
        },
        items: [
            {
                id: 'tns-essence-white',
                name: 'TNS Essence #White',
                image: getProdImg('tns-essence-white'),
                size: 'S',
                qty: 1,
                price: 250000,
            },
            {
                id: 'tns-legacy-navy',
                name: 'TNS Legacy #Navy',
                image: getProdImg('tns-legacy-navy'),
                size: 'S',
                qty: 1,
                price: 200000,
            },
        ],
    },
    {
        id: '#TNS-002',
        userId: '',
        date: '29 Nov 2026',
        source: 'WhatsApp',
        status: 'Menunggu Ongkir',
        paymentMethod: 'Transfer Bank',
        paymentStatus: 'Menunggu',
        courier: '',
        trackingNumber: '',
        shippingCost: null,
        customer: {
            name: 'B',
            phone: '081234567802',
            address: 'Jl. Juanda No. 45, Samarinda Ulu, Samarinda',
        },
        items: [
            {
                id: 'tns-essence-white',
                name: 'TNS Essence #White',
                image: getProdImg('tns-essence-white'),
                size: 'S',
                qty: 1,
                price: 250000,
            },
            {
                id: 'tns-legacy-navy',
                name: 'TNS Legacy #Navy',
                image: getProdImg('tns-legacy-navy'),
                size: 'S',
                qty: 1,
                price: 200000,
            },
        ],
    },
    {
        id: '#TNS-003',
        userId: '',
        date: '01 Des 2026',
        source: 'Instagram',
        status: 'Dikirim',
        paymentMethod: 'QRIS',
        paymentStatus: 'Lunas',
        courier: 'JNE Reguler',
        trackingNumber: 'JNE882910441',
        shippingCost: 10000,
        customer: {
            name: 'C',
            phone: '081234567803',
            address: 'Jl. Diponegoro No. 18, Bandung',
        },
        items: [
            {
                id: 'tns-essence-white',
                name: 'TNS Essence #White',
                image: getProdImg('tns-essence-white'),
                size: 'M',
                qty: 1,
                price: 250000,
            },
        ],
    },
    {
        id: '#TNS-004',
        userId: '',
        date: '02 Des 2026',
        source: 'Tiktok',
        status: 'Menunggu Bayar',
        paymentMethod: 'Transfer Bank',
        paymentStatus: 'Menunggu',
        courier: 'SiCepat',
        trackingNumber: '',
        shippingCost: 20000,
        customer: {
            name: 'D',
            phone: '081234567804',
            address: 'Jl. Ahmad Yani No. 77, Surabaya',
        },
        items: [
            {
                id: 'tns-legacy-navy',
                name: 'TNS Legacy #Navy',
                image: getProdImg('tns-legacy-navy'),
                size: 'S',
                qty: 1,
                price: 200000,
            },
        ],
    },
    {
        id: '#TNS-005',
        userId: '',
        date: '03 Des 2026',
        source: 'Website',
        status: 'Dibatalkan',
        paymentMethod: 'Transfer Bank',
        paymentStatus: 'Dibatalkan',
        courier: 'AnterAja',
        trackingNumber: '',
        shippingCost: 5000,
        customer: {
            name: 'E',
            phone: '081234567805',
            address: 'Jl. Malioboro No. 12, Yogyakarta',
        },
        items: [
            {
                id: 'tns-essence-white',
                name: 'TNS Essence #White',
                image: getProdImg('tns-essence-white'),
                size: 'XL',
                qty: 1,
                price: 250000,
            },
        ],
    },
    {
        id: '#TNS-006',
        userId: '',
        date: '04 Des 2026',
        source: 'WhatsApp',
        status: 'Selesai',
        paymentMethod: 'QRIS',
        paymentStatus: 'Lunas',
        courier: 'J&T Express',
        trackingNumber: 'JP991203847',
        shippingCost: 15000,
        customer: {
            name: 'F',
            phone: '081234567806',
            address: 'Jl. Gatot Subroto No. 9, Medan',
        },
        items: [
            {
                id: 'tns-legacy-navy',
                name: 'TNS Legacy #Navy',
                image: getProdImg('tns-legacy-navy'),
                size: 'L',
                qty: 1,
                price: 200000,
            },
        ],
    },
];

// Samakan format ID: "#TNS-006" dan "TNS-006" jadi sama
const normalizeOrderId = (orderId) =>
    decodeURIComponent(String(orderId || ''))
        .trim()
        .replace(/^#/, '')
        .toUpperCase();

// Samakan format nomor HP: "+62812..." / "62812..." jadi "0812..."
const normalizePhone = (phone) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.startsWith('62')) return `0${digits.slice(2)}`;
    return digits;
};

// Ambil nomor ID tertinggi + 1 agar tidak pernah bentrok/duplikat
const getNextOrderId = (orderList) => {
    const maxNum = orderList.reduce((max, item) => {
        const match = String(item.id || '').match(/(\d+)$/);
        const num = match ? parseInt(match[1], 10) : 0;
        return Math.max(max, num);
    }, 0);
    return `#TNS-${String(maxNum + 1).padStart(3, '0')}`;
};

export function OrderProvider({ children }) {
    const [orders, setOrders] = useState(() => {
        try {
            const saved = localStorage.getItem('tns_admin_orders');
            return saved ? JSON.parse(saved) : DEFAULT_ORDERS;
        } catch {
            return DEFAULT_ORDERS;
        }
    });

    const [products, setProducts] = useState(() => {
        try {
            const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
            if (saved) return JSON.parse(saved);
        } catch {
            // fallback
        }
        return INITIAL_PRODUCTS;
    });

    useEffect(() => {
        localStorage.setItem('tns_admin_orders', JSON.stringify(orders));
    }, [orders]);

    useEffect(() => {
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
    }, [products]);

    // Sinkronisasi real-time antar tab browser (misal Tab 1: Admin, Tab 2: Etalase)
    useEffect(() => {
        const handleStorageSync = (e) => {
            if (e.key === PRODUCTS_STORAGE_KEY && e.newValue) {
                try {
                    setProducts(JSON.parse(e.newValue));
                } catch { }
            }
            if (e.key === 'tns_admin_orders' && e.newValue) {
                try {
                    setOrders(JSON.parse(e.newValue));
                } catch { }
            }
        };
        window.addEventListener('storage', handleStorageSync);
        return () => window.removeEventListener('storage', handleStorageSync);
    }, []);

    const adjustStock = (items, direction = -1) => {
        setProducts((prev) =>
            prev.map((prod) => {
                const matched = items.filter((item) => item.id === prod.id);
                if (matched.length === 0) return prod;
                const nextVariants = { ...prod.variants };
                matched.forEach((m) => {
                    const current = nextVariants[m.size] ?? 0;
                    nextVariants[m.size] = Math.max(0, current + direction * m.qty);
                });
                return { ...prod, variants: nextVariants };
            })
        );
    };

    // Dipakai oleh Checkout Pelanggan
    const createOrder = ({ customer, paymentMethod, items, userId }) => {
        const now = new Date();
        const dateStr = now.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });

        const newOrder = {
            id: getNextOrderId(orders),
            userId: userId || '',
            date: dateStr,
            source: 'Website',
            status: 'Menunggu Ongkir',
            paymentMethod,
            paymentStatus: 'Menunggu',
            courier: '',
            trackingNumber: '',
            shippingCost: null,
            customer,
            items,
        };

        setOrders((prev) => [newOrder, ...prev]);
        return newOrder;
    };

    // Dipakai oleh Modal Catat Pesanan Baru (Admin)
    const createManualOrder = ({ customerName, whatsapp, source, isPaid, items }) => {
        const now = new Date();
        const dateStr = now.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });

        const newOrder = {
            id: getNextOrderId(orders),
            userId: '',
            date: dateStr,
            source: source || 'WhatsApp',
            status: isPaid ? 'Diproses' : 'Menunggu Bayar',
            paymentMethod: 'Transfer / Manual',
            paymentStatus: isPaid ? 'Lunas' : 'Menunggu',
            courier: 'Kurir Toko',
            trackingNumber: '',
            shippingCost: 0,
            customer: {
                name: customerName,
                phone: whatsapp,
                address: 'Pesanan Manual Admin',
            },
            items,
        };

        if (isPaid) {
            adjustStock(items, -1);
        }

        setOrders((prev) => [newOrder, ...prev]);
        return newOrder;
    };

    const updateOrder = (orderId, updates) => {
        setOrders((prev) =>
            prev.map((order) => (order.id === orderId ? { ...order, ...updates } : order))
        );
    };

    const confirmOrderPayment = (orderId) => {
        const target = orders.find((o) => o.id === orderId);
        if (target && target.paymentStatus !== 'Lunas') {
            adjustStock(target.items, -1);
        }
        updateOrder(orderId, {
            paymentStatus: 'Lunas',
            status: 'Diproses',
        });
    };

    const isOrderOwnedByUser = (order, user) => {
        if (!order || !user) return false;

        if (order.userId && user.id) {
            if (String(order.userId).trim().toLowerCase() === String(user.id).trim().toLowerCase()) {
                return true;
            }
        }

        if (user.phone && order.customer?.phone) {
            const userPhone = normalizePhone(user.phone);
            const orderPhone = normalizePhone(order.customer.phone);
            if (userPhone && orderPhone && userPhone === orderPhone) {
                return true;
            }
        }

        return false;
    };

    const getOrderById = (orderId) => {
        const target = normalizeOrderId(orderId);
        const matches = orders.filter((o) => normalizeOrderId(o.id) === target);
        if (matches.length === 0) return null;
        return matches.find((o) => Boolean(o.userId)) || matches[0];
    };

    const getUserOrderById = (orderId, user) => {
        if (!user) return null;
        const target = normalizeOrderId(orderId);
        return (
            orders.find(
                (o) => normalizeOrderId(o.id) === target && isOrderOwnedByUser(o, user)
            ) || null
        );
    };

    const getOrdersByUser = (user) => {
        if (!user) return [];
        return orders.filter((order) => isOrderOwnedByUser(order, user));
    };

    return (
        <OrderContext.Provider
            value={{
                orders,
                products,
                setProducts,
                createOrder,
                createManualOrder,
                updateOrder,
                confirmOrderPayment,
                getOrderById,
                getUserOrderById,
                isOrderOwnedByUser,
                getOrdersByUser,
            }}
        >
            {children}
        </OrderContext.Provider>
    );
}

export const useOrders = () => useContext(OrderContext);