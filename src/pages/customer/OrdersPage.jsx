import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { useOrders } from '../../context/OrderContext';
import { formatRupiah } from '../../utils/helpers';

export default function OrdersPage() {
    const { myOrders: orders, ordersLoading, ordersError, refreshMyOrders } = useOrders();
    const { user } = useAuth();

    useEffect(() => {
        refreshMyOrders(user?.id);
    }, [refreshMyOrders, user?.id]);

    return (
        <div className="bg-white min-h-screen pt-32 pb-24 px-4 sm:px-6">
            <div className="max-w-[1200px] mx-auto">
                <h1 className="text-3xl sm:text-[39px] font-bold text-black">
                    Pesanan Saya
                </h1>

                {(ordersLoading || ordersError) && (
                    <p role="status" className="mt-4 text-sm text-[#8C8E8D]">
                        {ordersLoading ? 'Memuat pesanan...' : ordersError}
                    </p>
                )}

                {orders.length === 0 ? (
                    <div className="mt-16 py-20 rounded-[20px] border border-[#8C8E8D]/60 text-center">
                        <Package className="w-10 h-10 mx-auto text-[#8C8E8D]" strokeWidth={1.5} />
                        <p className="mt-3 font-poppins text-lg font-bold text-[#090F15]">
                            Belum ada pesanan
                        </p>
                        <p className="text-sm text-[#8C8E8D] mt-1">
                            Pesanan yang kamu buat akan muncul di halaman ini.
                        </p>
                        <Link
                            to="/katalog"
                            className="mt-5 inline-block px-6 py-2 rounded-full bg-[#141937] text-white text-xs font-medium"
                        >
                            Mulai Belanja
                        </Link>
                    </div>
                ) : (
                    <div className="mt-10 space-y-10">
                        {orders.map((order) => {
                            const subtotal = order.items.reduce(
                                (sum, item) => sum + item.price * item.qty,
                                0
                            );
                            const total = subtotal + (order.shippingCost || 0);

                            return (
                                <div
                                    key={order.id}
                                    className="rounded-[20px] border border-[#8C8E8D] p-5 sm:p-6 space-y-4"
                                >
                                    {/* Header Kartu: ID & Tanggal | Status */}
                                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#8C8E8D]">
                                        <p className="text-[15px] sm:text-[16px] font-bold text-[#090F15]">
                                            {order.id} | {order.date}
                                        </p>
                                        <p className="text-[15px] sm:text-[16px] font-bold text-[#392D2D]">
                                            {order.status}
                                        </p>
                                    </div>

                                    {/* Daftar Item */}
                                    <div className="divide-y divide-[#E1E1D9]">
                                        {order.items.map((item, idx) => (
                                            <div
                                                key={`${order.id}-${item.id}-${item.size}-${idx}`}
                                                className="py-4 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                                            >
                                                <div className="flex items-center gap-4 min-w-0">
                                                    <div className="w-[80px] h-[80px] rounded-lg bg-[#F5F5F4] overflow-hidden shrink-0">
                                                        <img
                                                            src={item.image}
                                                            alt={item.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    </div>
                                                    <div className="space-y-1.5 min-w-0">
                                                        <p className="text-[15px] font-extrabold text-[#090F15] leading-snug">
                                                            {item.name}
                                                        </p>
                                                        <p className="text-[14px] font-light text-[#090F15]">
                                                            Ukuran: {item.size}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="text-right shrink-0 space-y-1">
                                                    <p className="text-[15px] text-[#8C8E8D]">{item.qty}x</p>
                                                    <p className="text-[15px] font-light text-[#090F15]">
                                                        {formatRupiah(item.price * item.qty)}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Footer Kartu: Tombol Detail | Total Pembayaran */}
                                    <div className="pt-4 border-t border-[#E1E1D9] flex flex-wrap items-center justify-between gap-4">
                                        <Link
                                            to={`/pesanan-saya/${String(order.id).replace(/^#/, '')}`}
                                            className="w-[130px] h-[34px] rounded-[10px] border border-[#141937] text-[15px] text-[#090F15] flex items-center justify-center hover:bg-[#141937] hover:text-white transition-colors"
                                        >
                                            Detail
                                        </Link>

                                        <div className="text-right">
                                            <p className="text-[15px] sm:text-[16px] font-light text-[#090F15]">
                                                Total Pembayaran :{' '}
                                                <span className="font-bold">{formatRupiah(total)}</span>
                                            </p>
                                            {order.shippingCost === null && (
                                                <p className="text-[11px] italic text-[#8C8E8D] mt-0.5">
                                                    *Belum termasuk ongkos kirim
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}