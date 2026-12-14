import { Fragment, useEffect, useState } from 'react';
import {
    Plus,
    Search,
    ChevronDown,
    ChevronRight,
    ChevronLeft,
    FileText,
    Truck,
    CheckCircle2,
    CreditCard,
} from 'lucide-react';
import { useOrders } from '../../context/OrderContext';
import { getErrorMessage } from '../../utils/api';
import { formatRupiah } from '../../utils/helpers';
import ModalCatatPesanan from '../../components/admin/ModalCatatPesanan';
import ModalInputOngkir from '../../components/admin/ModalInputOngkir';

const STATUS_BADGE_STYLES = {
    Diproses: 'bg-[#392D2D] text-white',
    'Menunggu Ongkir': 'bg-[#A99F44] text-white',
    Dikirim: 'bg-[#3C659E] text-white',
    'Menunggu Bayar': 'bg-[#63BCF6] text-white',
    Dibatalkan: 'bg-[#AE292C] text-white',
    Selesai: 'bg-[#578A56] text-white',
};

export default function OrdersPage() {
    const { orders, refreshOrders, updateOrder, confirmOrderPayment } = useOrders();

    useEffect(() => {
        refreshOrders();
    }, [refreshOrders]);

    const [statusFilter, setStatusFilter] = useState('Semua');
    const [sourceFilter, setSourceFilter] = useState('Semua Sumber');
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedRow, setExpandedRow] = useState(null);

    const [showCatatModal, setShowCatatModal] = useState(false);
    const [selectedOrderForOngkir, setSelectedOrderForOngkir] = useState(null);

    const countByStatus = (st) => orders.filter((o) => o.status === st).length;

    const TABS = [
        { key: 'Semua', label: `Semua (${orders.length})` },
        { key: 'Menunggu Ongkir', label: `Menunggu Ongkir (${countByStatus('Menunggu Ongkir')})` },
        { key: 'Menunggu Bayar', label: `Menunggu Bayar (${countByStatus('Menunggu Bayar')})` },
        { key: 'Diproses', label: `Diproses (${countByStatus('Diproses')})` },
        { key: 'Dikirim', label: `Dikirim (${countByStatus('Dikirim')})` },
        { key: 'Selesai', label: `Selesai (${countByStatus('Selesai')})` },
    ];

    const filteredOrders = orders.filter((order) => {
        const matchStatus = statusFilter === 'Semua' || order.status === statusFilter;
        const matchSource =
            sourceFilter === 'Semua Sumber' ||
            order.source?.toLowerCase() === sourceFilter.toLowerCase();
        const q = searchQuery.toLowerCase().trim();
        const matchSearch =
            !q ||
            order.id.toLowerCase().includes(q) ||
            order.customer?.name?.toLowerCase().includes(q);
        return matchStatus && matchSource && matchSearch;
    });

    const handleInputResi = async (orderId) => {
        const resi = window.prompt(`Masukkan nomor resi pengiriman untuk ${orderId}:`);
        if (resi && resi.trim()) {
            try {
                await updateOrder(orderId, { trackingNumber: resi.trim(), status: 'Dikirim' });
            } catch (error) {
                alert(getErrorMessage(error));
            }
        }
    };

    const handleMarkCompleted = async (orderId) => {
        try {
            await updateOrder(orderId, { status: 'Selesai' });
        } catch (error) {
            alert(getErrorMessage(error));
        }
    };

    const handleConfirmPayment = async (orderId) => {
        try {
            await confirmOrderPayment(orderId);
        } catch (error) {
            alert(getErrorMessage(error));
        }
    };

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="font-poppins">
                    <h1 className="text-3xl sm:text-[34px] font-medium text-black leading-tight">
                        Manajemen Pesanan
                    </h1>
                    <p className="text-sm text-black font-light mt-1">
                        Kelola pesanan masuk dari web, WhatsApp, dan DM serta perbarui status pengiriman.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setShowCatatModal(true)}
                    className="font-poppins h-[39px] rounded-[9px] bg-[#718495] text-white px-4 text-[13.5px] font-normal inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
                >
                    <Plus className="w-4 h-4" />
                    <span>Catat Pesanan</span>
                </button>
            </div>

            {/* Filter Bar Pill Putih */}
            <div className="bg-white rounded-[24px] xl:rounded-full p-2 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
                {/* Tab Status */}
                <div className="flex flex-wrap xl:flex-nowrap items-center gap-0.5 overflow-x-auto">
                    {TABS.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setStatusFilter(tab.key)}
                            className={`font-poppins px-2.5 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${statusFilter === tab.key
                                    ? 'bg-[#141A3A] text-white'
                                    : 'text-black hover:bg-[#E1E1D9]/60'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Search & Filter Sumber */}
                <div className="flex items-center gap-2 shrink-0">
                    <div className="relative flex-1 sm:w-[155px]">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari ID/Pelanggan..."
                            className="font-poppins w-full h-[34px] rounded-full border border-[#D3D1CE] pl-3 pr-7 text-[11px] text-black placeholder:text-[#8C8E8D] focus:outline-none focus:border-[#141A3A]"
                        />
                        <Search className="w-3.5 h-3.5 text-[#8C8E8D] absolute right-2.5 top-1/2 -translate-y-1/2" />
                    </div>

                    <div className="relative shrink-0">
                        <select
                            value={sourceFilter}
                            onChange={(e) => setSourceFilter(e.target.value)}
                            className="font-poppins h-[34px] rounded-full border border-[#D3D1CE] pl-3 pr-7 text-[11px] font-medium text-black bg-white appearance-none cursor-pointer focus:outline-none whitespace-nowrap"
                        >
                            <option value="Semua Sumber">Semua Sumber</option>
                            <option value="Website">Website</option>
                            <option value="WhatsApp">WhatsApp</option>
                            <option value="Instagram">Instagram</option>
                            <option value="Tiktok">Tiktok</option>
                        </select>
                        <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-black absolute right-2.5 top-1/2 -translate-y-1/2" />
                    </div>
                </div>
            </div>

            {/* Tabel Pesanan */}
            <div className="bg-white rounded-[20px] p-5">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[820px]">
                        <thead>
                            <tr className="border-b border-[#D3D1CE] text-[11px] font-medium text-[#090F15] whitespace-nowrap">
                                <th className="py-2.5 w-7"></th>
                                <th className="py-2.5 pr-3">ID Pesanan</th>
                                <th className="py-2.5 pr-3">Pelanggan</th>
                                <th className="py-2.5 pr-3">Sumber</th>
                                <th className="py-2.5 pr-3">Item</th>
                                <th className="py-2.5 pr-3">Total</th>
                                <th className="py-2.5 pr-3">Status</th>
                                <th className="py-2.5">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D3D1CE] text-[11px] text-[#090F15]">
                            {filteredOrders.map((order) => {
                                const isExpanded = expandedRow === order.id;
                                const firstItem = order.items[0];
                                const totalQty = order.items.reduce((sum, i) => sum + i.qty, 0);
                                const subtotal = order.items.reduce(
                                    (sum, i) => sum + i.price * i.qty,
                                    0
                                );
                                const grandTotal = subtotal + (order.shippingCost || 0);

                                return (
                                    <Fragment key={order.id}>
                                        <tr className="align-middle">
                                            {/* Tombol Expand */}
                                            <td className="py-3.5 pr-1">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setExpandedRow(isExpanded ? null : order.id)
                                                    }
                                                    className="p-1 text-[#1F1F1F] hover:bg-black/5 rounded cursor-pointer"
                                                >
                                                    {isExpanded ? (
                                                        <ChevronDown className="w-3.5 h-3.5" />
                                                    ) : (
                                                        <ChevronRight className="w-3.5 h-3.5" />
                                                    )}
                                                </button>
                                            </td>

                                            {/* ID & Tanggal */}
                                            <td className="py-3.5 pr-3 whitespace-nowrap">
                                                <p className="font-normal text-[#090F15]">{order.id}</p>
                                                <p className="text-[8px] text-[#8C8E8D] mt-0.5">{order.date}</p>
                                            </td>

                                            {/* Pelanggan */}
                                            <td className="py-3.5 pr-3 whitespace-nowrap">{order.customer?.name}</td>

                                            {/* Sumber */}
                                            <td className="py-3.5 pr-3 whitespace-nowrap">
                                                <span className="font-poppins inline-block bg-[#718495] text-white text-[9px] px-2.5 py-0.5 rounded-full">
                                                    {order.source}
                                                </span>
                                            </td>

                                            {/* Item Ringkas */}
                                            <td className="py-3.5 pr-3">
                                                <div className="flex items-center gap-1.5 whitespace-nowrap">
                                                    <span>
                                                        {firstItem?.name} ({firstItem?.size})
                                                    </span>
                                                    {order.items.length > 1 && (
                                                        <span className="font-poppins bg-[#8C8E8D] text-white text-[7px] px-2 py-0.5 rounded-full shrink-0">
                                                            Lainnya
                                                        </span>
                                                    )}
                                                </div>
                                                {order.items.length > 1 && (
                                                    <p className="text-[8px] text-[#8C8E8D] mt-0.5 whitespace-nowrap">
                                                        Total {totalQty} pcs
                                                    </p>
                                                )}
                                            </td>

                                            {/* Total & Ongkir */}
                                            <td className="py-3.5 pr-3 whitespace-nowrap">
                                                <p>{formatRupiah(grandTotal)},00</p>
                                                <p className="text-[8px] text-[#8C8E8D] mt-0.5">
                                                    Ongkir:{' '}
                                                    {order.shippingCost !== null && order.shippingCost !== undefined
                                                        ? formatRupiah(order.shippingCost)
                                                        : 'belum diisi'}
                                                </p>
                                            </td>

                                            {/* Status Pill */}
                                            <td className="py-3.5 pr-3 whitespace-nowrap">
                                                <span
                                                    className={`font-poppins inline-block text-[9px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap ${STATUS_BADGE_STYLES[order.status] || 'bg-[#141937] text-white'
                                                        }`}
                                                >
                                                    {order.status}
                                                </span>
                                            </td>

                                            {/* Aksi */}
                                            <td className="py-3.5 whitespace-nowrap">
                                                {order.status === 'Diproses' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleInputResi(order.id)}
                                                        className="font-poppins w-[112px] py-1 px-2 border border-black bg-white text-[#10162E] text-[9px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap hover:bg-[#10162E] hover:text-white transition-colors cursor-pointer"
                                                    >
                                                        <span>Input Resi</span>
                                                        <FileText className="w-3 h-3 shrink-0" />
                                                    </button>
                                                )}

                                                {order.status === 'Menunggu Ongkir' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedOrderForOngkir(order)}
                                                        className="font-poppins w-[112px] py-1 px-2 border border-black bg-white text-[#10162E] text-[9px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap hover:bg-[#10162E] hover:text-white transition-colors cursor-pointer"
                                                    >
                                                        <span>Input Ongkir</span>
                                                        <Truck className="w-3 h-3 shrink-0" />
                                                    </button>
                                                )}

                                                {order.status === 'Dikirim' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleMarkCompleted(order.id)}
                                                        className="font-poppins w-[112px] py-1 px-2 border border-black bg-white text-[#10162E] text-[9px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap hover:bg-[#10162E] hover:text-white transition-colors cursor-pointer"
                                                    >
                                                        <span>Tandai Selesai</span>
                                                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                                                    </button>
                                                )}

                                                {order.status === 'Menunggu Bayar' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleConfirmPayment(order.id)}
                                                        className="font-poppins w-[112px] py-1 px-1.5 border border-black bg-white text-[#10162E] text-[9px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap hover:bg-[#10162E] hover:text-white transition-colors cursor-pointer"
                                                    >
                                                        <span>Konfirmasi Bayar</span>
                                                        <CreditCard className="w-3 h-3 shrink-0" />
                                                    </button>
                                                )}

                                                {order.status === 'Dibatalkan' && (
                                                    <span className="italic text-[10px] text-[#8C8E8D]">
                                                        Stok Dikembalikan
                                                    </span>
                                                )}

                                                {order.status === 'Selesai' && (
                                                    <span className="italic text-[10px] text-[#8C8E8D]">
                                                        Stok Dikurangi
                                                    </span>
                                                )}
                                            </td>
                                        </tr>

                                        {/* Baris Rincian Item yang Bisa Dibuka (#E1E1D9) */}
                                        {isExpanded && (
                                            <tr className="bg-white">
                                                <td colSpan={4}></td>
                                                <td colSpan={4} className="pb-4 pt-1">
                                                    <div className="max-w-[340px] rounded-[6px] bg-[#E1E1D9] px-3 py-2 space-y-1.5">
                                                        {order.items.map((item, idx) => (
                                                            <div
                                                                key={`${order.id}-detail-${idx}`}
                                                                className="flex items-center justify-between text-[9.5px] text-[#090F15]"
                                                            >
                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                    <span className="font-medium">{item.name}</span>
                                                                    <span>•</span>
                                                                    <span>{item.size}</span>
                                                                    <span>•</span>
                                                                    <span>x{item.qty}</span>
                                                                    {item.batchName && (
                                                                        <span className="px-1.5 py-0.5 rounded bg-white text-[8px] font-medium text-[#141937]">
                                                                            {item.batchName}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <span className="text-[10.5px]">
                                                                    {formatRupiah(item.price * item.qty)},00
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Bawah Kanan */}
                <div className="mt-5 flex items-center justify-end gap-4 text-[#8C8E8D]">
                    <button type="button" className="p-1 hover:text-black cursor-pointer">
                        <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" className="p-1 hover:text-black cursor-pointer">
                        <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {/* Modal Catat Pesanan Baru */}
            {showCatatModal && (
                <ModalCatatPesanan
                    isOpen={showCatatModal}
                    onClose={() => setShowCatatModal(false)}
                />
            )}

            {/* Modal Input Ongkos Kirim */}
            <ModalInputOngkir
                order={selectedOrderForOngkir}
                onClose={() => setSelectedOrderForOngkir(null)}
                onSave={updateOrder}
            />
        </div>
    );
}