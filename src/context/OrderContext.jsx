import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getErrorMessage } from '../utils/api';
import { fetchProducts, saveProductApi, deleteProductApi } from '../utils/productApi';
import {
    fetchOrders,
    fetchMyOrders,
    createOrderApi,
    createManualOrderApi,
    updateOrderApi,
    confirmOrderApi,
} from '../utils/orderApi';

const OrderContext = createContext();

const messageOf = (error) => (error.isAxiosError ? getErrorMessage(error) : error.message);

export function OrderProvider({ children }) {
    const [allProducts, setAllProducts] = useState([]);
    const [productsLoading, setProductsLoading] = useState(true);
    const [productsError, setProductsError] = useState('');

    const [adminOrders, setAdminOrders] = useState([]);
    const [customerOrders, setCustomerOrders] = useState([]);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [ordersError, setOrdersError] = useState('');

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

    useEffect(() => {
        refreshProducts();
    }, [refreshProducts]);

    const loadOrders = useCallback(async (loader, setter) => {
        setOrdersLoading(true);
        try {
            setter(await loader());
            setOrdersError('');
        } catch (error) {
            setOrdersError(getErrorMessage(error));
        } finally {
            setOrdersLoading(false);
        }
    }, []);

    const refreshOrders = useCallback(
        () => loadOrders(fetchOrders, setAdminOrders),
        [loadOrders]
    );
    const refreshMyOrders = useCallback(
        (userId) => loadOrders(() => fetchMyOrders(userId), setCustomerOrders),
        [loadOrders]
    );

    const products = allProducts.filter((p) => p.publishStatus !== 'Arsip');

    // Foto item diambil dari data produk
    const withImages = (list) =>
        list.map((order) => ({
            ...order,
            items: order.items.map((item) => ({
                ...item,
                image: allProducts.find((p) => p.id === item.id)?.image || '',
            })),
        }));
    const orders = withImages(adminOrders);
    const myOrders = withImages(customerOrders);

    const saveProduct = async (product, id) => {
        await saveProductApi(product, id);
        await refreshProducts();
    };

    const deleteProduct = async (id) => {
        await deleteProductApi(id);
        await refreshProducts();
    };

    const toApiItems = (items) =>
        items.map((item) => {
            const variantId = products.find((p) => p.id === item.id)?.variantIds[item.size];
            if (!variantId) {
                throw new Error(
                    `${item.name} ukuran ${item.size} sudah tidak tersedia. Hapus lalu pilih ulang.`
                );
            }
            return { product_variant_id: variantId, quantity: item.qty };
        });

    // Checkout pelanggan. Melempar error agar halaman bisa menampilkan pesannya.
    const createOrder = async ({ customer, paymentMethod, items, userId }) => {
        try {
            const order = await createOrderApi(
                {
                    customer_name: customer.name,
                    customer_phone: customer.phone,
                    shipping_address: customer.address,
                    payment_method: paymentMethod,
                    notes: customer.notes || '',
                    maps_url: customer.mapsUrl || '',
                    items: toApiItems(items),
                },
                userId
            );
            await refreshMyOrders(userId);
            return order;
        } catch (error) {
            throw new Error(messageOf(error));
        }
    };

    // Aksi admin: tampilkan pesan bila gagal, lalu muat ulang data
    const runAdminAction = async (action) => {
        try {
            await action();
            return true;
        } catch (error) {
            alert(messageOf(error));
            return false;
        } finally {
            await Promise.all([refreshOrders(), refreshProducts()]);
        }
    };

    const createManualOrder = ({ customerName, whatsapp, source, isPaid, items }) =>
        runAdminAction(() =>
            createManualOrderApi({
                customer_name: customerName,
                customer_phone: whatsapp === '-' ? '' : whatsapp,
                source: source || 'WhatsApp',
                is_paid: isPaid,
                items: toApiItems(items),
            })
        );

    const dbIdOf = (orderId) => adminOrders.find((o) => o.id === orderId)?.dbId;

    const updateOrder = (orderId, updates) =>
        runAdminAction(() => {
            let body = { status: updates.status === 'Dibatalkan' ? 'CANCELLED' : 'COMPLETED' };
            if (updates.shippingCost !== undefined) {
                body = { shipping_cost: updates.shippingCost, courier: updates.courier };
            } else if (updates.trackingNumber) {
                body = { tracking_number: updates.trackingNumber };
            }
            return updateOrderApi(dbIdOf(orderId), body);
        });

    const confirmOrderPayment = (orderId) =>
        runAdminAction(() => confirmOrderApi(dbIdOf(orderId)));

    return (
        <OrderContext.Provider
            value={{
                orders,
                myOrders,
                ordersLoading,
                ordersError,
                refreshOrders,
                refreshMyOrders,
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
            }}
        >
            {children}
        </OrderContext.Provider>
    );
}

export const useOrders = () => useContext(OrderContext);
