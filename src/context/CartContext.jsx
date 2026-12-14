import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export function CartProvider({ children }) {
    const { user } = useAuth();
    const storageKey = user?.id ? `tns_cart_${user.id}` : null;

    const [cart, setCart] = useState([]);

    // Muat keranjang milik akun yang login, kosongkan saat logout
    useEffect(() => {
        if (!storageKey) {
            setCart([]);
            return;
        }
        try {
            const saved = localStorage.getItem(storageKey);
            setCart(saved ? JSON.parse(saved) : []);
        } catch {
            setCart([]);
        }
    }, [storageKey]);

    const updateCartState = (updater) => {
        if (!storageKey) return;
        setCart((prev) => {
            const next = typeof updater === 'function' ? updater(prev) : updater;
            try {
                localStorage.setItem(storageKey, JSON.stringify(next));
            } catch {
                // abaikan jika localStorage penuh
            }
            return next;
        });
    };

    const addToCart = (product, size, qty = 1) => {
        if (!user) return false;

        updateCartState((prev) => {
            const existingIndex = prev.findIndex(
                (item) => item.id === product.id && item.size === size
            );
            const maxStock = product.variants?.[size] || 1;

            if (existingIndex > -1) {
                const updated = [...prev];
                updated[existingIndex] = {
                    ...updated[existingIndex],
                    qty: Math.min(updated[existingIndex].qty + qty, maxStock),
                    maxStock,
                    batchName: product.batchName || updated[existingIndex].batchName || 'Batch 1',
                    color: product.color || updated[existingIndex].color || '',
                    variantId: product.variantIds?.[size] ?? updated[existingIndex].variantId ?? null,
                };
                return updated;
            }

            return [
                ...prev,
                {
                    id: product.id,
                    name: product.name,
                    price: product.price,
                    image: product.image,
                    batchName: product.batchName || 'Batch 1',
                    color: product.color || '',
                    variantId: product.variantIds?.[size] ?? null,
                    size,
                    qty: Math.min(qty, maxStock),
                    maxStock,
                },
            ];
        });

        return true;
    };

    const updateQty = (id, size, newQty) => {
        if (!user) return;
        if (newQty <= 0) {
            removeFromCart(id, size);
            return;
        }
        updateCartState((prev) =>
            prev.map((item) =>
                item.id === id && item.size === size
                    ? { ...item, qty: Math.min(newQty, item.maxStock) }
                    : item
            )
        );
    };

    const removeFromCart = (id, size) => {
        if (!user) return;
        updateCartState((prev) =>
            prev.filter((item) => !(item.id === id && item.size === size))
        );
    };

    const clearCart = () => {
        if (!user) return;
        updateCartState([]);
    };

    const totalItems = user ? cart.reduce((sum, item) => sum + item.qty, 0) : 0;
    const subtotal = user
        ? cart.reduce((sum, item) => sum + item.price * item.qty, 0)
        : 0;

    return (
        <CartContext.Provider
            value={{ cart, addToCart, updateQty, removeFromCart, clearCart, totalItems, subtotal }}
        >
            {children}
        </CartContext.Provider>
    );
}

export const useCart = () => useContext(CartContext);