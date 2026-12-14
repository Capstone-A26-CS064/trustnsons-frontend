import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getErrorMessage, hasValidAdminToken } from '../utils/api';
import { fetchProducts, saveProductApi, deleteProductApi } from '../utils/productApi';
import {
    fetchAdminOrdersApi,
    fetchOrdersByCodesApi,
    createOrderApi,
    updateOrderApi,
    confirmOrderApi,
} from '../utils/orderApi';

const OrderContext = createContext();

const CUSTOMER_ORDERS_KEY = 'tns_customer_orders';
const ORDER_SYNC_PING_KEY = 'tns_order_sync_ping';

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

const readCustomerOrdersFromStorage = () => {
    try {
        const saved = localStorage.getItem(CUSTOMER_ORDERS_KEY);
        const parsed = saved ? JSON.parse(saved) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const notifyOrderSync = () => {
    try {
        localStorage.setItem(ORDER_SYNC_PING_KEY, String(Date.now()));
    } catch {
        // abaikan jika storage dibatasi
    }
};

export function OrderProvider({ children }) {
    const [adminOrders, setAdminOrders] = useState([]);
    const [customerOrders, setCustomerOrders] = useState(readCustomerOrdersFromStorage);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [ordersError, setOrdersError] = useState('');
    const [lastSyncedAt, setLastSyncedAt] = useState(null);

    // Produk dan stok berasal dari backend
    const [allProducts, setAllProducts] = useState([]);
    const [productsLoading, setProductsLoading] = useState(true);
    const [productsError, setProductsError] = useState('');

    const refreshProducts = useCallback(async () => {
        try {
            setAllProducts(await fetchProducts());
            setProductsError('');
        } catch (error) {
            setProductsError(getErrorMessage(error));
        } finally {
            setProductsLoading(false);
        }
    }, []);

    const refreshOrders = useCallback(async ({ silent = false } = {}) => {
        if (!hasValidAdminToken()) return [];
        if (!silent) setOrdersLoading(true);
        try {
            const list = await fetchAdminOrdersApi();
            setAdminOrders(list);
            setOrdersError('');
            setLastSyncedAt(new Date());
            return list;
        } catch (error) {
            setOrdersError(getErrorMessage(error));
            return [];
        } finally {
            if (!silent) setOrdersLoading(false);
        }
    }, []);

    const refreshCustomerOrders = useCallback(async () => {
        const current = readCustomerOrdersFromStorage();
        const codes = current.map((o) => o.id).filter(Boolean);
        if (codes.length === 0) return [];
        try {
            const freshList = await fetchOrdersByCodesApi(codes);
            if (freshList.length === 0) return current;

            const freshMap = new Map(freshList.map((o) => [normalizeOrderId(o.id), o]));
            const merged = current.map((localOrder) => {
                const fresh = freshMap.get(normalizeOrderId(localOrder.id));
                if (!fresh) return localOrder;
                return {
                    ...fresh,
                    userId: fresh.userId || localOrder.userId || '',
                };
            });

            setCustomerOrders(merged);
            try {
                localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(merged));
            } catch {
                // abaikan
            }
            return merged;
        } catch {
            return current;
        }
    }, []);

    useEffect(() => {
        refreshProducts();
        if (hasValidAdminToken()) {
            refreshOrders();
        } else {
            refreshCustomerOrders();
        }
    }, [refreshProducts, refreshOrders, refreshCustomerOrders]);

    // Simpan riwayat pesanan pelanggan di browser agar halaman "Pesanan Saya" tetap tampil
    useEffect(() => {
        try {
            localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(customerOrders));
        } catch {
            // abaikan jika penuh
        }
    }, [customerOrders]);

    // Sinkronisasi real-time antar tab browser (Tab 1: Pelanggan Checkout -> Tab 2: Dasbor Admin)
    useEffect(() => {
        const handleStorageSync = (e) => {
            if (e.key === CUSTOMER_ORDERS_KEY && e.newValue) {
                try {
                    const parsed = JSON.parse(e.newValue);
                    if (Array.isArray(parsed)) setCustomerOrders(parsed);
                } catch {
                    // abaikan
                }
            }
            if (e.key === ORDER_SYNC_PING_KEY) {
                if (hasValidAdminToken()) {
                    refreshOrders({ silent: true });
                    refreshProducts();
                } else {
                    refreshCustomerOrders();
                }
            }
        };

        const handleFocus = () => {
            if (hasValidAdminToken()) {
                refreshOrders({ silent: true });
            }
        };

        window.addEventListener('storage', handleStorageSync);
        window.addEventListener('focus', handleFocus);
        return () => {
            window.removeEventListener('storage', handleStorageSync);
            window.removeEventListener('focus', handleFocus);
        };
    }, [refreshOrders, refreshProducts, refreshCustomerOrders]);

    const saveProduct = async (product, id) => {
        await saveProductApi(product, id);
        await refreshProducts();
    };

    const deleteProduct = async (id) => {
        await deleteProductApi(id);
        await refreshProducts();
    };

    const products = useMemo(
        () => allProducts.filter((p) => p.publishStatus !== 'Arsip'),
        [allProducts]
    );

    const resolveApiItems = (items) => {
        return items.map((item) => {
            const matchedProd = allProducts.find(
                (p) => String(p.id) === String(item.id)
            );
            const variantId =
                item.variantId || matchedProd?.variantIds?.[item.size] || null;
            if (!variantId) {
                throw new Error(
                    `Varian ukuran ${item.size} untuk "${item.name}" tidak ditemukan di server. Muat ulang halaman lalu coba lagi.`
                );
            }
            const resolvedColor = String(
                item.color || matchedProd?.color || ''
            ).trim();
            if (!resolvedColor || resolvedColor.toLowerCase() === 'unknown') {
                throw new Error(
                    `Warna untuk produk "${item.name}" wajib dipilih terlebih dahulu.`
                );
            }
            return {
                product_variant_id: Number(variantId),
                quantity: Number(item.qty) || 1,
                color: resolvedColor,
            };
        });
    };

    // Dipakai oleh Checkout Pelanggan -> langsung kirim ke backend DB
    const createOrder = async ({ customer, paymentMethod, items, userId }) => {
        const apiItems = resolveApiItems(items);

        const { order: savedOrder, whatsapp } = await createOrderApi({
            customer_name: customer.name,
            customer_phone: customer.phone,
            shipping_address: customer.address,
            source: 'Website',
            payment_method: paymentMethod || 'Transfer Bank',
            notes: customer.notes || '',
            maps_url: customer.mapsUrl || '',
            customer_user_id: userId || '',
            items: apiItems,
        });

        const enrichedOrder = {
            ...savedOrder,
            userId: savedOrder.userId || userId || '',
            whatsapp,
        };

        setCustomerOrders((prev) => [
            enrichedOrder,
            ...prev.filter((o) => normalizeOrderId(o.id) !== normalizeOrderId(enrichedOrder.id)),
        ]);

        if (hasValidAdminToken()) {
            setAdminOrders((prev) => [
                enrichedOrder,
                ...prev.filter((o) => normalizeOrderId(o.id) !== normalizeOrderId(enrichedOrder.id)),
            ]);
            setLastSyncedAt(new Date());
        }

        notifyOrderSync();
        return enrichedOrder;
    };

    // Dipakai oleh Modal Catat Pesanan Baru (Admin) -> langsung simpan ke backend DB
    const createManualOrder = async ({ customerName, whatsapp, source, isPaid, items }) => {
        const apiItems = resolveApiItems(items);

        const { order: created } = await createOrderApi({
            customer_name: customerName,
            customer_phone: whatsapp || '-',
            shipping_address: 'Pesanan Manual Admin',
            source: source || 'WhatsApp',
            payment_method: 'Transfer / Manual',
            courier: 'Kurir Toko',
            shipping_cost: 0,
            status: isPaid ? 'PENDING' : 'WAITING_PAYMENT',
            items: apiItems,
        });

        let finalOrder = created;
        if (isPaid && created.dbId) {
            finalOrder = await confirmOrderApi(created.dbId);
            await refreshProducts();
        }

        setAdminOrders((prev) => [
            finalOrder,
            ...prev.filter((o) => normalizeOrderId(o.id) !== normalizeOrderId(finalOrder.id)),
        ]);
        setLastSyncedAt(new Date());
        notifyOrderSync();
        return finalOrder;
    };

    const findOrderRecord = (orderId) => {
        const target = normalizeOrderId(orderId);
        return (
            adminOrders.find((o) => normalizeOrderId(o.id) === target) ||
            customerOrders.find((o) => normalizeOrderId(o.id) === target) ||
            null
        );
    };

    const upsertOrderInState = (updatedOrder) => {
        const target = normalizeOrderId(updatedOrder.id);
        setAdminOrders((prev) =>
            prev.map((o) => (normalizeOrderId(o.id) === target ? updatedOrder : o))
        );
        setCustomerOrders((prev) =>
            prev.map((o) =>
                normalizeOrderId(o.id) === target
                    ? { ...updatedOrder, userId: updatedOrder.userId || o.userId || '' }
                    : o
            )
        );
        setLastSyncedAt(new Date());
        notifyOrderSync();
    };

    const updateOrder = async (orderId, updates) => {
        const existing = findOrderRecord(orderId);
        if (!existing?.dbId) {
            throw new Error('Pesanan tidak ditemukan di database.');
        }

        const updated = await updateOrderApi(existing.dbId, updates);
        upsertOrderInState(updated);
        return updated;
    };

    const confirmOrderPayment = async (orderId) => {
        const existing = findOrderRecord(orderId);
        if (!existing?.dbId) {
            throw new Error('Pesanan tidak ditemukan di database.');
        }

        const confirmed = await confirmOrderApi(existing.dbId);
        upsertOrderInState(confirmed);
        await refreshProducts();
        return confirmed;
    };

    const isOrderOwnedByUser = (order, user) => {
        if (!order || !user) return false;

        if (order.userId && user.id) {
            if (
                String(order.userId).trim().toLowerCase() ===
                String(user.id).trim().toLowerCase()
            ) {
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

    // Gabungkan daftar unik untuk pencarian detail order pelanggan
    const combinedOrders = useMemo(() => {
        const seen = new Set();
        const result = [];
        for (const o of [...adminOrders, ...customerOrders]) {
            const key = normalizeOrderId(o.id);
            if (!seen.has(key)) {
                seen.add(key);
                result.push(o);
            }
        }
        return result;
    }, [adminOrders, customerOrders]);

    const getOrderById = (orderId) => {
        const target = normalizeOrderId(orderId);
        const matches = combinedOrders.filter((o) => normalizeOrderId(o.id) === target);
        if (matches.length === 0) return null;
        return matches.find((o) => Boolean(o.userId)) || matches[0];
    };

    const getUserOrderById = (orderId, user) => {
        if (!user) return null;
        const target = normalizeOrderId(orderId);
        return (
            combinedOrders.find(
                (o) => normalizeOrderId(o.id) === target && isOrderOwnedByUser(o, user)
            ) || null
        );
    };

    const getOrdersByUser = (user) => {
        if (!user) return [];
        return combinedOrders.filter((order) => isOrderOwnedByUser(order, user));
    };

    // Untuk admin, gunakan data live dari backend DB; untuk pelanggan, gunakan pesanan pelanggan
    const orders = hasValidAdminToken() ? adminOrders : customerOrders;

    return (
        <OrderContext.Provider
            value={{
                orders,
                adminOrders,
                customerOrders,
                ordersLoading,
                ordersError,
                lastSyncedAt,
                refreshOrders,
                refreshCustomerOrders,
                products,
                allProducts,
                productsLoading,
                productsError,
                refreshProducts,
                saveProduct,
                deleteProduct,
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
