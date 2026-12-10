import { useOrders } from '../../context/OrderContext';

export default function ProductsStatus() {
    const { productsLoading, productsError, refreshProducts } = useOrders();

    if (!productsLoading && !productsError) return null;

    return (
        <div
            role="status"
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-full bg-[#141937] text-white text-sm px-5 py-2.5 shadow-lg max-w-[92vw]"
        >
            <span>{productsLoading ? 'Memuat produk...' : productsError}</span>
            {!productsLoading && (
                <button type="button" onClick={refreshProducts} className="underline cursor-pointer">
                    Coba lagi
                </button>
            )}
        </div>
    );
}
