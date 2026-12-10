import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, MapPin, Package } from 'lucide-react';
import { useOrders } from '../../context/OrderContext';
import { useAuth } from '../../context/AuthContext';
import { formatRupiah } from '../../utils/helpers';

const STEPS = ['Dipesan', 'Dibayar', 'Dikirim', 'Selesai'];

function getStepIndex(status) {
    switch (status) {
        case 'Menunggu Ongkir':
        case 'Menunggu Bayar':
            return 0;
        case 'Diproses':
            return 1;
        case 'Dikirim':
            return 2;
        case 'Selesai':
            return 3;
        default:
            return -1;
    }
}

function WhatsAppIcon({ className = 'w-5 h-5' }) {
    return (
        <svg
            viewBox="0 0 32 32"
            fill="currentColor"
            className={className}
            aria-hidden="true"
        >
            <path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.26.59 4.46 1.71 6.4L3.1 29l6.78-1.78a12.75 12.75 0 0 0 6.12 1.56h.01c7.06 0 12.8-5.74 12.8-12.8 0-3.42-1.33-6.64-3.75-9.05A12.7 12.7 0 0 0 16.004 3.2zm0 23.42h-.01a10.6 10.6 0 0 1-5.41-1.48l-.39-.23-4.02 1.05 1.07-3.92-.25-.4a10.56 10.56 0 0 1-1.63-5.64c0-5.86 4.77-10.63 10.64-10.63 2.84 0 5.51 1.11 7.52 3.12a10.56 10.56 0 0 1 3.11 7.51c0 5.86-4.77 10.62-10.63 10.62zm5.83-7.96c-.32-.16-1.89-.93-2.18-1.04-.29-.11-.5-.16-.72.16-.21.32-.82 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66s1.15 3.09 1.31 3.3c.16.21 2.26 3.45 5.48 4.84.77.33 1.36.53 1.83.68.77.24 1.47.21 2.02.13.62-.09 1.89-.77 2.16-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37z" />
        </svg>
    );
}

export default function OrderDetailPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const { myOrders, ordersLoading, ordersError, refreshMyOrders } = useOrders();
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        refreshMyOrders(user?.id);
    }, [refreshMyOrders, user?.id]);

    const order = myOrders.find((o) => o.id === id) || null;

    if (!order && (ordersLoading || ordersError)) {
        return (
            <div className="min-h-screen bg-white pt-40 text-center" role="status">
                {ordersLoading ? 'Memuat pesanan...' : ordersError}
            </div>
        );
    }

    if (!order) {
        return (
            <div className="bg-white min-h-[calc(100vh-160px)] pt-36 pb-24 px-4 text-center">
                <Package
                    className="w-10 h-10 mx-auto text-[#8C8E8D]"
                    strokeWidth={1.5}
                />
                <h1 className="mt-3 font-poppins text-2xl font-bold text-[#090F15]">
                    Pesanan tidak ditemukan
                </h1>
                <p className="text-sm text-[#8C8E8D] mt-1">
                    Pesanan ini tidak tersedia atau bukan milik akun yang sedang login.
                </p>
                <Link
                    to="/pesanan-saya"
                    className="mt-6 inline-block px-6 py-2.5 rounded-full bg-[#141937] text-white text-sm font-medium"
                >
                    Kembali ke Pesanan Saya
                </Link>
            </div>
        );
    }

    const activeStep = getStepIndex(order.status);
    const isCancelled = order.status === 'Dibatalkan';
    const subtotal = order.items.reduce(
        (sum, item) => sum + item.price * item.qty,
        0
    );
    const total = subtotal + (order.shippingCost || 0);

    const handleCopyResi = async () => {
        if (!order.trackingNumber) return;
        try {
            await navigator.clipboard.writeText(order.trackingNumber);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // fallback jika browser membatasi clipboard
        }
    };

    const handleContactAdmin = () => {
        const adminWa = import.meta.env.VITE_ADMIN_WA || '6281234567890';
        const message = `Halo Admin Trust & Sons, saya ingin menanyakan status pesanan *${order.id}* atas nama *${order.customer?.name || user?.name || 'Pelanggan'}*. Terima kasih!`;
        window.open(
            `https://wa.me/${adminWa}?text=${encodeURIComponent(message)}`,
            '_blank',
            'noopener,noreferrer'
        );
    };

    return (
        <div className="bg-white min-h-screen pt-32 pb-24 px-4 sm:px-6">
            <div className="max-w-[1200px] mx-auto">
                {/* Back Link */}
                <Link
                    to="/pesanan-saya"
                    className="inline-flex items-center gap-1.5 text-[15px] text-[#8C8E8D] hover:text-black transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Pesanan Saya</span>
                </Link>

                {/* Header Sejajar dengan Stepper 4 Tahap di Kanan */}
                <div className="mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div>
                        <h1 className="text-3xl sm:text-[36px] font-bold text-black leading-tight">
                            Detail Pesanan
                        </h1>
                        <p className="mt-1.5 text-[15px] text-[#8C8E8D]">
                            <span className="font-bold text-[#090F15]">{order.id}</span> •{' '}
                            {order.date} •{' '}
                            <span className="font-semibold text-[#392D2D]">
                                {order.status}
                            </span>
                        </p>
                    </div>

                    {/* Stepper 4 Tahap */}
                    {isCancelled ? (
                        <div className="inline-flex items-center px-4 py-2 rounded-full bg-red-50 border border-red-200 text-xs font-semibold text-red-700 self-start lg:self-auto">
                            Pesanan Dibatalkan
                        </div>
                    ) : (
                        <div className="w-full lg:w-auto lg:min-w-[420px] rounded-[16px] border border-[#8C8E8D]/60 px-5 py-4">
                            <div className="flex items-center justify-between">
                                {STEPS.map((label, idx) => {
                                    const completed = idx <= activeStep;
                                    const lineCompleted = idx < activeStep;
                                    return (
                                        <div
                                            key={label}
                                            className={`flex items-center ${idx < STEPS.length - 1 ? 'flex-1' : ''
                                                }`}
                                        >
                                            <div className="flex flex-col items-center">
                                                <div
                                                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${completed
                                                            ? 'bg-[#141937] text-white'
                                                            : 'bg-[#E1E1D9] text-[#8C8E8D]'
                                                        }`}
                                                >
                                                    {completed ? (
                                                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                                                    ) : (
                                                        idx + 1
                                                    )}
                                                </div>
                                                <span
                                                    className={`mt-1.5 text-[11px] font-poppins whitespace-nowrap ${completed
                                                            ? 'font-semibold text-[#090F15]'
                                                            : 'text-[#8C8E8D]'
                                                        }`}
                                                >
                                                    {label}
                                                </span>
                                            </div>

                                            {idx < STEPS.length - 1 && (
                                                <div
                                                    className={`flex-1 h-[2px] mx-2 -mt-5 transition-colors ${lineCompleted ? 'bg-[#141937]' : 'bg-[#D3D1CE]'
                                                        }`}
                                                />
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Konten 2 Kolom */}
                <div className="mt-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* KIRI: Produk Dipesan & Informasi Pengiriman */}
                    <div className="lg:col-span-7 space-y-6">
                        {/* Kartu Produk Dipesan */}
                        <div className="rounded-[20px] border border-[#8C8E8D] p-5 sm:p-6">
                            <h2 className="font-poppins text-lg font-bold text-[#090F15] pb-3 border-b border-[#E1E1D9]">
                                Produk Dipesan
                            </h2>

                            <div className="divide-y divide-[#E1E1D9] mt-2">
                                {order.items.map((item, idx) => (
                                    <div
                                        key={`${order.id}-${item.id}-${item.size}-${idx}`}
                                        className="py-4 last:pb-1 flex items-center justify-between gap-4"
                                    >
                                        <div className="flex items-center gap-4 min-w-0">
                                            <div className="w-[76px] h-[76px] rounded-lg bg-[#F5F5F4] overflow-hidden shrink-0">
                                                <img
                                                    src={item.image}
                                                    alt={item.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                            <div className="space-y-1 min-w-0">
                                                <p className="text-[15px] font-extrabold text-[#090F15] leading-snug">
                                                    {item.name}
                                                </p>
                                                <p className="text-[13px] font-light text-[#090F15]">
                                                    Ukuran: {item.size}
                                                </p>
                                                <p className="text-[12px] text-[#8C8E8D]">
                                                    {item.qty}x {formatRupiah(item.price)}
                                                </p>
                                            </div>
                                        </div>

                                        <p className="text-[15px] font-medium text-[#090F15] shrink-0">
                                            {formatRupiah(item.price * item.qty)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Kartu Informasi Pengiriman */}
                        <div className="rounded-[20px] border border-[#8C8E8D] p-5 sm:p-6 space-y-4">
                            <h2 className="font-poppins text-lg font-bold text-[#090F15] pb-3 border-b border-[#E1E1D9]">
                                Informasi Pengiriman
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-xs text-[#8C8E8D]">Penerima</p>
                                    <p className="font-semibold text-[#090F15] mt-0.5">
                                        {order.customer?.name || '-'}
                                    </p>
                                    <p className="text-xs text-[#090F15] mt-0.5">
                                        {order.customer?.phone || '-'}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-[#8C8E8D]">Kurir Pengiriman</p>
                                    <p className="font-semibold text-[#090F15] mt-0.5">
                                        {order.courier || 'Menunggu Konfirmasi Admin'}
                                    </p>
                                </div>
                            </div>

                            <div className="text-sm">
                                <p className="text-xs text-[#8C8E8D]">Alamat Pengiriman</p>
                                <p className="text-[#090F15] leading-relaxed mt-0.5">
                                    {order.customer?.address || '-'}
                                </p>
                                {order.customer?.mapsUrl && (
                                    <a
                                        href={order.customer.mapsUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-medium text-[#141937] underline mt-1.5"
                                    >
                                        <MapPin className="w-3.5 h-3.5" />
                                        <span>Lihat Titik Google Maps</span>
                                    </a>
                                )}
                            </div>

                            {order.customer?.notes && (
                                <div className="text-sm">
                                    <p className="text-xs text-[#8C8E8D]">Catatan</p>
                                    <p className="text-[#090F15] mt-0.5">
                                        {order.customer.notes}
                                    </p>
                                </div>
                            )}

                            {/* Kotak Nomor Resi + Tombol Kapsul Salin Nomor Resi (#718495) */}
                            <div className="pt-2">
                                <div className="rounded-[14px] bg-[#F5F5F4] border border-[#E1E1D9] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="text-[11px] text-[#8C8E8D]">Nomor Resi</p>
                                        <p className="font-poppins text-sm font-bold text-[#090F15] mt-0.5">
                                            {order.trackingNumber || 'Belum tersedia'}
                                        </p>
                                    </div>

                                    {order.trackingNumber && (
                                        <button
                                            type="button"
                                            onClick={handleCopyResi}
                                            className="font-poppins inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#718495] text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
                                        >
                                            {copied ? (
                                                <>
                                                    <Check className="w-3.5 h-3.5" />
                                                    <span>Tersalin!</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="w-3.5 h-3.5" />
                                                    <span>Salin Nomor Resi</span>
                                                </>
                                            )}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* KANAN: Ringkasan Pembayaran */}
                    <div className="lg:col-span-5 rounded-[20px] border border-[#8C8E8D] p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
                        <h2 className="font-poppins text-lg font-bold text-[#090F15] pb-3 border-b border-[#E1E1D9]">
                            Ringkasan Pembayaran
                        </h2>

                        {/* Pil Metode & Status Pembayaran (#718495 & #778D70) */}
                        <div className="space-y-3 text-sm">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[#8C8E8D]">Metode Pembayaran</span>
                                <span className="font-poppins px-3.5 py-1 rounded-full bg-[#718495] text-white text-xs font-medium">
                                    {order.paymentMethod || 'Transfer Bank'}
                                </span>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[#8C8E8D]">Status Pembayaran</span>
                                <span
                                    className={`font-poppins px-3.5 py-1 rounded-full text-white text-xs font-medium ${order.paymentStatus === 'Lunas'
                                            ? 'bg-[#778D70]'
                                            : order.paymentStatus === 'Dibatalkan'
                                                ? 'bg-[#A60F0F]'
                                                : 'bg-[#A99F44]'
                                        }`}
                                >
                                    {order.paymentStatus || 'Menunggu'}
                                </span>
                            </div>
                        </div>

                        <hr className="border-t border-[#E1E1D9]" />

                        {/* Rincian Nominal */}
                        <div className="space-y-3 text-[15px] text-[#090F15]">
                            <div className="flex items-center justify-between">
                                <span className="font-light">Subtotal Produk</span>
                                <span className="font-medium">{formatRupiah(subtotal)}</span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="font-light">Biaya Pengiriman</span>
                                <span className="font-medium text-right">
                                    {order.shippingCost !== null
                                        ? formatRupiah(order.shippingCost)
                                        : 'Dihitung admin via WA'}
                                </span>
                            </div>

                            <hr className="border-t border-black" />

                            <div>
                                <div className="flex items-center justify-between text-[17px] font-bold text-[#090F15]">
                                    <span>Total Pembayaran</span>
                                    <span>{formatRupiah(total)}</span>
                                </div>
                                {order.shippingCost === null && (
                                    <p className="text-[11px] italic text-[#8C8E8D] text-right mt-1">
                                        *Belum termasuk ongkos kirim
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Tombol Hubungi Admin via WhatsApp */}
                        <button
                            type="button"
                            onClick={handleContactAdmin}
                            className="w-full h-[52px] rounded-[10px] bg-[#141937] text-white text-[15px] font-bold flex items-center justify-center gap-2.5 hover:opacity-90 transition-opacity cursor-pointer"
                        >
                            <WhatsAppIcon className="w-5 h-5 shrink-0" />
                            <span>Hubungi Admin via WhatsApp</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}