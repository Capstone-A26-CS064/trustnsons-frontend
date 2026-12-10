import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Plus, ArrowRight } from 'lucide-react';
import { useOrders } from '../../context/OrderContext';
import { formatRupiah } from '../../utils/helpers';
import ModalCatatPesanan from '../../components/admin/ModalCatatPesanan';

const SALES_BARS = [
    { label: 'Sen', value: 45 },
    { label: 'Sel', value: 62 },
    { label: 'Rab', value: 38 },
    { label: 'Kam', value: 78 },
    { label: 'Jum', value: 90 },
    { label: 'Sab', value: 100 },
    { label: 'Min', value: 70 },
];

export default function DashboardPage() {
    const { orders, products, confirmOrderPayment, updateOrder } = useOrders();
    const [period, setPeriod] = useState('Bulan Ini');
    const [showCatatModal, setShowCatatModal] = useState(false);

    // Hitung metrik ringkasan
    const newOrdersCount = orders.filter(
        (o) => o.status === 'Menunggu Ongkir' || o.status === 'Menunggu Bayar'
    ).length;

    // Daftar peringatan stok menipis (<= 3 pcs)
    const lowStockItems = [];
    products.forEach((prod) => {
        Object.entries(prod.variants || {}).forEach(([size, qty]) => {
            if (qty <= 3) {
                lowStockItems.push({
                    id: `${prod.id}-${size}`,
                    name: prod.name,
                    image: prod.image,
                    size,
                    qty,
                });
            }
        });
    });

    const handleInputResi = (orderId) => {
        const resi = window.prompt(`Masukkan nomor resi pengiriman untuk ${orderId}:`);
        if (resi && resi.trim()) {
            updateOrder(orderId, { trackingNumber: resi.trim(), status: 'Dikirim' });
        }
    };

    return (
        <div className="space-y-8">
            {/* Header Dasbor Utama */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="font-poppins">
                    <h1 className="text-3xl sm:text-[34px] font-medium text-black leading-tight">
                        Dasbor Utama
                    </h1>
                    <p className="text-sm text-black font-light mt-1">
                        Ringkasan penjualan, pesanan masuk, dan status stok toko.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {/* Filter Periode */}
                    <div className="relative">
                        <select
                            value={period}
                            onChange={(e) => setPeriod(e.target.value)}
                            className="font-poppins h-[39px] rounded-[9px] bg-white px-3.5 pr-8 text-[13.5px] text-[#141937] appearance-none shadow-2xs cursor-pointer focus:outline-none"
                        >
                            <option value="Bulan Ini">Bulan Ini</option>
                            <option value="Minggu Ini">Minggu Ini</option>
                            <option value="Hari Ini">Hari Ini</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1F1F1F]" />
                    </div>

                    {/* Tombol + Catat Pesanan (#718495) */}
                    <button
                        type="button"
                        onClick={() => setShowCatatModal(true)}
                        className="font-poppins h-[39px] rounded-[9px] bg-[#718495] text-white px-4 text-[13.5px] font-normal inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Catat Pesanan</span>
                    </button>
                </div>
            </div>

            {/* Baris 1: 4 Kartu KPI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {/* KPI 1: Pesanan Baru */}
                <div className="bg-white rounded-[18px] p-4 space-y-2.5 min-w-0">
                    <p className="font-poppins text-xs font-medium text-black">Pesanan Baru</p>
                    <hr className="border-black" />
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span className="font-poppins text-xl xl:text-[22px] font-medium text-black whitespace-nowrap">
                            {newOrdersCount || 3}
                        </span>
                        <span className="font-poppins bg-[#392D2D] text-white text-[9.5px] px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                            Perlu dikonfirmasi
                        </span>
                    </div>
                </div>

                {/* KPI 2: Total Penjualan */}
                <div className="bg-white rounded-[18px] p-4 space-y-2.5 min-w-0">
                    <p className="font-poppins text-xs font-medium text-black">Total Penjualan</p>
                    <hr className="border-black" />
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span className="font-poppins text-lg xl:text-[19px] font-medium text-black whitespace-nowrap">
                            Rp 4.850.000
                        </span>
                        <span className="font-poppins bg-[#778D70] text-white text-[9.5px] px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                            +18%
                        </span>
                    </div>
                </div>

                {/* KPI 3: Produk Terjual */}
                <div className="bg-white rounded-[18px] p-4 space-y-2.5 min-w-0">
                    <p className="font-poppins text-xs font-medium text-black">Produk Terjual</p>
                    <hr className="border-black" />
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span className="font-poppins text-xl xl:text-[22px] font-medium text-black whitespace-nowrap">
                            26 pcs
                        </span>
                        <span className="font-poppins bg-[#E1E1D9] text-black text-[9.5px] px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                            19 transaksi lunas
                        </span>
                    </div>
                </div>

                {/* KPI 4: Stok Menipis */}
                <div className="bg-white rounded-[18px] p-4 space-y-2.5 min-w-0">
                    <p className="font-poppins text-xs font-medium text-black">Stok Menipis</p>
                    <hr className="border-black" />
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span className="font-poppins text-xl xl:text-[22px] font-medium text-black whitespace-nowrap">
                            {lowStockItems.length} Varian
                        </span>
                        <span className="font-poppins bg-[#A60F0F] text-white text-[9.5px] px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                            Sisa &le; 3 pcs
                        </span>
                    </div>
                </div>
            </div>
            {/* Baris 2: Grafik Penjualan & Peringatan Stok Menipis */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Kiri: Grafik Penjualan */}
                <div className="lg:col-span-7 bg-white rounded-[18px] p-5 flex flex-col justify-between">
                    <div>
                        <h2 className="font-poppins text-xs font-medium text-black pb-2.5 border-b border-black">
                            Grafik Penjualan
                        </h2>
                    </div>

                    <div className="pt-8 pb-2 px-2 flex items-end justify-between gap-3 h-[210px]">
                        {SALES_BARS.map((bar) => (
                            <div
                                key={bar.label}
                                className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                            >
                                <div className="w-full max-w-[36px] bg-[#E1E1D9] rounded-t-lg h-[150px] flex items-end overflow-hidden">
                                    <div
                                        style={{ height: `${bar.value}%` }}
                                        className="w-full bg-[#141937] rounded-t-lg transition-all duration-300"
                                    />
                                </div>
                                <span className="font-poppins text-[11px] text-[#8C8E8D]">
                                    {bar.label}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Kanan: Peringatan Stok Menipis */}
                <div className="lg:col-span-5 bg-white rounded-[18px] p-5">
                    <div className="flex items-center justify-between pb-2.5 border-b border-black">
                        <h2 className="font-poppins text-xs font-medium text-black">
                            Peringatan Stok Menipis
                        </h2>
                        <Link
                            to="/admin/produk"
                            className="font-poppins text-[11px] font-light text-black inline-flex items-center gap-1 hover:underline"
                        >
                            <span>Kelola</span>
                            <ArrowRight className="w-3 h-3" />
                        </Link>
                    </div>

                    <div className="divide-y divide-[#D3D1CE]">
                        {lowStockItems.slice(0, 3).map((item) => (
                            <div
                                key={item.id}
                                className="py-3 flex items-center justify-between gap-3"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <img
                                        src={item.image}
                                        alt={item.name}
                                        className="w-[54px] h-[54px] rounded-md object-cover bg-[#F5F5F4] shrink-0"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-extrabold text-[#090F15] truncate">
                                            {item.name}
                                        </p>
                                        <p className="text-[10px] font-light text-[#090F15] mt-0.5">
                                            Ukuran: {item.size}
                                        </p>
                                    </div>
                                </div>

                                {item.qty === 0 ? (
                                    <span className="font-poppins bg-[#D3D1CE] text-white text-[9px] px-2.5 py-0.5 rounded-full shrink-0">
                                        Habis
                                    </span>
                                ) : (
                                    <span className="font-poppins bg-[#A60F0F] text-white text-[9px] px-2.5 py-0.5 rounded-full shrink-0">
                                        Sisa {item.qty}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Baris 3: Pesanan Terbaru Masuk */}
            <div className="bg-white rounded-[18px] p-5">
                <div className="flex items-center justify-between pb-2.5 border-b border-black">
                    <h2 className="font-poppins text-xs font-medium text-black">
                        Pesanan Terbaru Masuk
                    </h2>
                    <Link
                        to="/admin/pesanan"
                        className="font-poppins text-[11px] font-light text-black inline-flex items-center gap-1 hover:underline"
                    >
                        <span>Lihat Semua</span>
                        <ArrowRight className="w-3 h-3" />
                    </Link>
                </div>

                <div className="overflow-x-auto mt-3">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-[#D3D1CE] text-[11px] font-medium text-[#090F15]">
                                <th className="py-2.5 pr-4">ID Pesanan</th>
                                <th className="py-2.5 pr-4">Pelanggan</th>
                                <th className="py-2.5 pr-4">Total</th>
                                <th className="py-2.5 pr-4">Status</th>
                                <th className="py-2.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D3D1CE] text-[11px] text-[#090F15]">
                            {orders.slice(0, 3).map((order) => {
                                const subtotal = order.items.reduce(
                                    (sum, it) => sum + it.price * it.qty,
                                    0
                                );
                                const isLunas = order.paymentStatus === 'Lunas';

                                return (
                                    <tr key={order.id}>
                                        <td className="py-3 pr-4 font-normal">{order.id}</td>
                                        <td className="py-3 pr-4">{order.customer?.name}</td>
                                        <td className="py-3 pr-4">{formatRupiah(subtotal)},00</td>
                                        <td className="py-3 pr-4">
                                            {isLunas ? (
                                                <span className="font-poppins bg-[#578A56] text-white text-[9px] px-3 py-0.5 rounded-full">
                                                    Lunas
                                                </span>
                                            ) : (
                                                <span className="font-poppins bg-[#D4C437] text-white text-[9px] px-3 py-0.5 rounded-full">
                                                    Menunggu
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 text-right">
                                            {isLunas ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleInputResi(order.id)}
                                                    className="font-poppins w-[106px] py-1 rounded-[3px] border border-[#10162E] bg-white text-[#10162E] text-[9px] font-normal hover:bg-[#10162E] hover:text-white transition-colors cursor-pointer"
                                                >
                                                    Input Resi
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => confirmOrderPayment(order.id)}
                                                    className="font-poppins w-[106px] py-1 rounded-[3px] bg-[#10162E] text-white text-[9px] font-normal hover:opacity-90 transition-opacity cursor-pointer"
                                                >
                                                    Konfirmasi Lunas
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Catat Pesanan Baru */}
            <ModalCatatPesanan
                isOpen={showCatatModal}
                onClose={() => setShowCatatModal(false)}
            />
        </div>
    );
}