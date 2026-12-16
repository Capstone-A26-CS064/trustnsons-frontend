import { useEffect, useMemo, useState } from 'react';
import {
    ChevronDown,
    Plus,
    RefreshCw,
    Download,
    Filter,
    TrendingUp,
    TrendingDown,
    AlertTriangle,
    CheckCircle2,
    Info,
    Package,
} from 'lucide-react';
import { useOrders } from '../../context/OrderContext';
import { getErrorMessage } from '../../utils/api';
import { formatRupiah } from '../../utils/helpers';
import {
    buildSalesRows,
    buildCatalogVariants,
    computeBatchAnalytics,
    buildSalesCsv,
} from '../../utils/batchAnalytics';
import {
    SizeDistributionChart,
    UnpickedRatioChart,
    ColorDonutChart,
    SizeColorHeatmap,
    BatchRevenueBarChart,
    BatchPcsLineChart,
} from '../../components/admin/BatchAnalyticsCharts';
import SalesSummaryCard from '../../components/admin/SalesSummaryCard';
import ModalCatatPesanan from '../../components/admin/ModalCatatPesanan';
import ModalInputOngkir from '../../components/admin/ModalInputOngkir';

const AUTO_REFRESH_MS = 15000;

export default function DashboardPage() {
    const {
        orders,
        allProducts,
        products,
        ordersLoading,
        ordersError,
        lastSyncedAt,
        refreshOrders,
        refreshProducts,
        confirmOrderPayment,
        updateOrder,
    } = useOrders();

    const [selectedBatch, setSelectedBatch] = useState('Semua Batch');
    const [selectedSizes, setSelectedSizes] = useState(null);
    const [selectedColors, setSelectedColors] = useState(null);
    const [activeTab, setActiveTab] = useState('summary');
    const [showCatatModal, setShowCatatModal] = useState(false);
    const [selectedOrderForOngkir, setSelectedOrderForOngkir] = useState(null);
    const [syncing, setSyncing] = useState(false);

    useEffect(() => {
        refreshOrders();
        refreshProducts();

        const intervalId = setInterval(() => {
            refreshOrders({ silent: true });
        }, AUTO_REFRESH_MS);

        return () => clearInterval(intervalId);
    }, [refreshOrders, refreshProducts]);

    const handleManualRefresh = async () => {
        if (syncing) return;
        setSyncing(true);
        try {
            await Promise.all([refreshOrders({ silent: true }), refreshProducts()]);
        } finally {
            setSyncing(false);
        }
    };

    const allSalesRows = useMemo(
        () => buildSalesRows(orders, allProducts),
        [orders, allProducts]
    );

    const catalogVariants = useMemo(
        () => buildCatalogVariants(allProducts),
        [allProducts]
    );

    const analytics = useMemo(
        () =>
            computeBatchAnalytics(allSalesRows, {
                selectedBatch,
                selectedSizes,
                selectedColors,
                catalogVariants,
            }),
        [allSalesRows, selectedBatch, selectedSizes, selectedColors, catalogVariants]
    );

    const {
        effectiveBatch,
        batchesSorted,
        availableSizes,
        availableColors,
        filteredRows,
        kpis,
        sizeDistribution,
        top1Size,
        top2Size,
        sizeGapPct,
        pickupSummary,
        colorDistribution,
        topValidColor,
        combinations,
        minComboQty,
        hasEnoughComboVariation,
        lowestCombos,
        heatmap,
        batchSummary,
    } = analytics;

    const activeSizes = selectedSizes ?? availableSizes;
    const activeColors = selectedColors ?? availableColors;

    const toggleSize = (size) => {
        const current = selectedSizes ?? availableSizes;
        const exists = current.includes(size);
        const next = exists ? current.filter((s) => s !== size) : [...current, size];
        setSelectedSizes(next.length === availableSizes.length ? null : next);
    };

    const toggleColor = (color) => {
        const current = selectedColors ?? availableColors;
        const exists = current.includes(color);
        const next = exists ? current.filter((c) => c !== color) : [...current, color];
        setSelectedColors(next.length === availableColors.length ? null : next);
    };

    const hasCustomFilter =
        effectiveBatch !== 'Semua Batch' ||
        selectedSizes !== null ||
        selectedColors !== null;

    const resetFilters = () => {
        setSelectedBatch('Semua Batch');
        setSelectedSizes(null);
        setSelectedColors(null);
    };

    const pendingOrdersCount = orders.filter(
        (o) => o.status === 'Menunggu Ongkir' || o.status === 'Menunggu Bayar'
    ).length;

    const lowStockItems = useMemo(() => {
        const list = [];
        products.forEach((prod) => {
            Object.entries(prod.variants || {}).forEach(([size, qty]) => {
                if (Number(qty) <= 3) {
                    list.push({
                        id: `${prod.id}-${size}`,
                        name: prod.name,
                        batchName: prod.batchName,
                        image: prod.image,
                        size,
                        qty: Number(qty),
                    });
                }
            });
        });
        return list;
    }, [products]);

    const handleDownloadCsv = () => {
        const csvContent = buildSalesCsv(filteredRows);
        const blob = new Blob([`\uFEFF${csvContent}`], {
            type: 'text/csv;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `trustnsons_${effectiveBatch.toLowerCase().replace(/\s+/g, '_')}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleConfirmPayment = async (orderId) => {
        try {
            await confirmOrderPayment(orderId);
        } catch (err) {
            alert(getErrorMessage(err));
        }
    };

    const handleInputResi = async (orderId) => {
        const resi = window.prompt(`Masukkan nomor resi pengiriman untuk ${orderId}:`);
        if (resi && resi.trim()) {
            try {
                await updateOrder(orderId, { trackingNumber: resi.trim(), status: 'Dikirim' });
            } catch (err) {
                alert(getErrorMessage(err));
            }
        }
    };

    const handleMarkCompleted = async (orderId) => {
        try {
            await updateOrder(orderId, { status: 'Selesai' });
        } catch (err) {
            alert(getErrorMessage(err));
        }
    };

    const formatSignedRupiah = (delta) => {
        if (delta === null || delta === undefined) return '';
        const prefix = delta > 0 ? '+' : delta < 0 ? '-' : '';
        return `${prefix}${formatRupiah(Math.abs(delta))}`;
    };

    const lastSyncedText = lastSyncedAt
        ? lastSyncedAt.toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
          })
        : null;

    return (
        <div className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="font-poppins">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-2xl sm:text-[32px] font-medium text-black leading-tight">
                            Dasbor Penjualan per Batch
                        </h1>
                        <span className="inline-flex items-center gap-1.5 bg-white text-[#141937] text-[10.5px] font-medium px-3 py-1 rounded-full shadow-2xs">
                            <span className="w-2 h-2 rounded-full bg-[#578A56] animate-pulse" />
                            <span>
                                Otomatis terisi
                                {lastSyncedText ? ` • ${lastSyncedText}` : ''}
                            </span>
                        </span>
                    </div>
                    <p className="text-xs sm:text-sm text-black font-light mt-1">
                        Periode Aktif:{' '}
                        <strong className="font-semibold text-[#141937]">{effectiveBatch}</strong>{' '}
                        | Total Batch Terdata:{' '}
                        <strong className="font-semibold text-[#141937]">
                            {batchesSorted.length} Batch
                        </strong>{' '}
                        | Pesanan Masuk:{' '}
                        <strong className="font-semibold text-[#141937]">{orders.length}</strong>
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                        <select
                            aria-label="Pilih Periode Batch"
                            value={effectiveBatch}
                            onChange={(e) => setSelectedBatch(e.target.value)}
                            className="font-poppins h-[39px] rounded-[9px] bg-white px-3.5 pr-9 text-[13px] font-medium text-[#141937] appearance-none shadow-2xs cursor-pointer focus:outline-none"
                        >
                            <option value="Semua Batch">Semua Batch</option>
                            {batchesSorted.map((b) => (
                                <option key={b} value={b}>
                                    {b}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1F1F1F]" />
                    </div>

                    <button
                        type="button"
                        onClick={handleManualRefresh}
                        disabled={syncing}
                        title="Muat ulang data terbaru"
                        className="font-poppins h-[39px] rounded-[9px] bg-white text-[#141937] px-3 text-[13px] font-medium inline-flex items-center gap-1.5 shadow-2xs hover:bg-[#141937] hover:text-white transition-colors cursor-pointer disabled:opacity-60"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                        <span className="hidden sm:inline">Sinkronkan</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowCatatModal(true)}
                        className="font-poppins h-[39px] rounded-[9px] bg-[#718495] text-white px-4 text-[13px] font-normal inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Catat Pesanan</span>
                    </button>
                </div>
            </div>

            {ordersError && (
                <div className="rounded-[14px] bg-red-50 border border-red-200 px-4 py-3 text-xs font-poppins text-red-700 flex items-center justify-between gap-3">
                    <span>Gagal memuat pesanan dari server: {ordersError}</span>
                    <button
                        type="button"
                        onClick={handleManualRefresh}
                        className="underline font-semibold cursor-pointer shrink-0"
                    >
                        Coba lagi
                    </button>
                </div>
            )}

            {allSalesRows.length > 0 && (
                <div className="bg-white rounded-[18px] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                        <div className="flex items-center gap-1.5 text-xs font-poppins font-medium text-[#141937]">
                            <Filter className="w-3.5 h-3.5" />
                            <span>Filter:</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-poppins text-[11px] text-[#8C8E8D] mr-1">
                                Ukuran:
                            </span>
                            {availableSizes.map((size) => {
                                const isActive = activeSizes.includes(size);
                                return (
                                    <button
                                        key={size}
                                        type="button"
                                        onClick={() => toggleSize(size)}
                                        className={`font-poppins px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                                            isActive
                                                ? 'bg-[#141937] text-white'
                                                : 'bg-[#E1E1D9]/70 text-[#8C8E8D] hover:text-black'
                                        }`}
                                    >
                                        {size}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-poppins text-[11px] text-[#8C8E8D] mr-1">
                                Warna:
                            </span>
                            {availableColors.map((color) => {
                                const isActive = activeColors.includes(color);
                                return (
                                    <button
                                        key={color}
                                        type="button"
                                        onClick={() => toggleColor(color)}
                                        className={`font-poppins px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                                            isActive
                                                ? 'bg-[#718495] text-white'
                                                : 'bg-[#E1E1D9]/70 text-[#8C8E8D] hover:text-black'
                                        }`}
                                    >
                                        {color}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {hasCustomFilter && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="font-poppins text-[11.5px] font-medium text-[#141937] underline hover:opacity-75 self-start lg:self-auto shrink-0 cursor-pointer"
                        >
                            Reset Filter
                        </button>
                    )}
                </div>
            )}

            {ordersLoading && orders.length === 0 ? (
                <div className="bg-white rounded-[18px] p-12 text-center font-poppins text-sm text-[#8C8E8D]">
                    Memuat data penjualan per batch dari server...
                </div>
            ) : allSalesRows.length === 0 ? (
                <div className="bg-white rounded-[18px] p-10 text-center space-y-3">
                    <Package className="w-10 h-10 mx-auto text-[#718495]" strokeWidth={1.5} />
                    <h2 className="font-poppins text-lg font-semibold text-[#141937]">
                        Belum ada data pemesanan
                    </h2>
                    <p className="font-poppins text-xs sm:text-sm text-[#8C8E8D] max-w-lg mx-auto">
                        Dasbor penjualan per batch ini akan otomatis terisi begitu ada pemesanan baru
                        dari pelanggan melalui halaman checkout, atau saat admin mencatat pesanan manual.
                    </p>
                    <button
                        type="button"
                        onClick={() => setShowCatatModal(true)}
                        className="mt-2 font-poppins h-[38px] rounded-full bg-[#141937] text-white px-5 text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Catat Pesanan Pertama</span>
                    </button>
                </div>
            ) : filteredRows.length === 0 ? (
                <div className="bg-white rounded-[18px] p-10 text-center space-y-3">
                    <Info className="w-8 h-8 mx-auto text-[#718495]" />
                    <p className="font-poppins text-sm text-[#090F15]">
                        Tidak ada data yang cocok dengan filter batch, ukuran, dan warna yang dipilih.
                    </p>
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="font-poppins px-4 py-1.5 rounded-full bg-[#141937] text-white text-xs font-medium cursor-pointer"
                    >
                        Tampilkan Semua Data
                    </button>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                        <div className="bg-white rounded-[18px] p-4 space-y-2.5 min-w-0">
                            <p className="font-poppins text-xs font-medium text-black">
                                Total Pendapatan
                            </p>
                            <hr className="border-black" />
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                <span className="font-poppins text-lg xl:text-[20px] font-semibold text-black whitespace-nowrap">
                                    {formatRupiah(kpis.totalRevenue)}
                                </span>
                                {kpis.revDelta !== null ? (
                                    <span
                                        className={`font-poppins text-[9.5px] px-2 py-0.5 rounded-full inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-white ${
                                            kpis.revDelta >= 0 ? 'bg-[#578A56]' : 'bg-[#A60F0F]'
                                        }`}
                                    >
                                        {kpis.revDelta >= 0 ? (
                                            <TrendingUp className="w-3 h-3" />
                                        ) : (
                                            <TrendingDown className="w-3 h-3" />
                                        )}
                                        <span>
                                            {formatSignedRupiah(kpis.revDelta)} vs {kpis.prevBatchName}
                                        </span>
                                    </span>
                                ) : (
                                    <span className="font-poppins bg-[#E1E1D9] text-[#141937] text-[9.5px] px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                                        {effectiveBatch}
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="bg-white rounded-[18px] p-4 space-y-2.5 min-w-0">
                            <p className="font-poppins text-xs font-medium text-black">
                                Total Terjual
                            </p>
                            <hr className="border-black" />
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                <span className="font-poppins text-xl xl:text-[22px] font-semibold text-black whitespace-nowrap">
                                    {kpis.totalPcs.toLocaleString('id-ID')} pcs
                                </span>
                                {kpis.pcsDelta !== null ? (
                                    <span
                                        className={`font-poppins text-[9.5px] px-2 py-0.5 rounded-full inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-white ${
                                            kpis.pcsDelta >= 0 ? 'bg-[#578A56]' : 'bg-[#A60F0F]'
                                        }`}
                                    >
                                        <span>
                                            {kpis.pcsDelta >= 0 ? `+${kpis.pcsDelta}` : kpis.pcsDelta}{' '}
                                            pcs vs {kpis.prevBatchName}
                                        </span>
                                    </span>
                                ) : (
                                    <span className="font-poppins bg-[#E1E1D9] text-black text-[9.5px] px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                                        {filteredRows.length} item pesanan
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="bg-white rounded-[18px] p-4 space-y-2.5 min-w-0">
                            <p className="font-poppins text-xs font-medium text-black">
                                Pembeli Unik
                            </p>
                            <hr className="border-black" />
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                <span className="font-poppins text-xl xl:text-[22px] font-semibold text-black whitespace-nowrap">
                                    {kpis.uniqueCustomers.toLocaleString('id-ID')} orang
                                </span>
                                <span className="font-poppins bg-[#392D2D] text-white text-[9.5px] px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                                    {pendingOrdersCount > 0
                                        ? `${pendingOrdersCount} perlu konfirmasi`
                                        : 'Semua terkonfirmasi'}
                                </span>
                            </div>
                        </div>

                        <div className="bg-white rounded-[18px] p-4 space-y-2.5 min-w-0">
                            <p className="font-poppins text-xs font-medium text-black">
                                Rata-rata Harga / Pcs
                            </p>
                            <hr className="border-black" />
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                <span className="font-poppins text-lg xl:text-[20px] font-semibold text-black whitespace-nowrap">
                                    {formatRupiah(Math.round(kpis.avgPrice))}
                                </span>
                                <span
                                    className={`font-poppins text-[9.5px] px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 text-white ${
                                        lowStockItems.length > 0 ? 'bg-[#A60F0F]' : 'bg-[#578A56]'
                                    }`}
                                >
                                    {lowStockItems.length > 0
                                        ? `${lowStockItems.length} stok menipis`
                                        : 'Stok aman'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <SalesSummaryCard orders={orders} />

                    <section className="space-y-4">
                        <h2 className="font-poppins text-base sm:text-lg font-semibold text-[#141937]">
                            1. Pola Pemesanan &amp; Pengambilan per Ukuran
                        </h2>

                        {top1Size && (
                            <div className="rounded-[14px] bg-[#EEF5EE] border border-[#578A56]/35 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-[13px] text-[#1E3A1E] font-poppins">
                                <CheckCircle2 className="w-4 h-4 text-[#578A56] shrink-0 mt-0.5" />
                                <p>
                                    <strong>[BQ 1.1] Ukuran Terlaris:</strong>{' '}
                                    <strong>{top1Size.size}</strong> ({top1Size.quantity} pcs /{' '}
                                    <strong>{top1Size.pct}%</strong>)
                                    {top2Size ? (
                                        <>
                                            , unggul <strong>{sizeGapPct} poin persen</strong> dari
                                            urutan kedua yaitu <strong>{top2Size.size}</strong> (
                                            {top2Size.quantity} pcs / {top2Size.pct}%).
                                        </>
                                    ) : (
                                        '.'
                                    )}
                                </p>
                            </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                            <SizeDistributionChart
                                data={sizeDistribution}
                                selectedBatch={effectiveBatch}
                            />
                            <UnpickedRatioChart
                                data={pickupSummary}
                                selectedBatch={effectiveBatch}
                            />
                        </div>
                    </section>

                    <section className="space-y-4">
                        <h2 className="font-poppins text-base sm:text-lg font-semibold text-[#141937]">
                            2. Preferensi Warna &amp; Kombinasi Ukuran–Warna
                        </h2>

                        <div className="space-y-2.5">
                            {topValidColor ? (
                                <div className="rounded-[14px] bg-[#EEF5EE] border border-[#578A56]/35 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-[13px] text-[#1E3A1E] font-poppins">
                                    <CheckCircle2 className="w-4 h-4 text-[#578A56] shrink-0 mt-0.5" />
                                    <p>
                                        <strong>[BQ 2.1] Warna Paling Diminati:</strong>{' '}
                                        <strong>{topValidColor.color}</strong> dengan kontribusi{' '}
                                        <strong>{topValidColor.pct}%</strong> (
                                        {topValidColor.quantity} pcs dari total {kpis.totalPcs} pcs
                                        pada periode ini).
                                    </p>
                                </div>
                            ) : (
                                <div className="rounded-[14px] bg-[#EEF3F8] border border-[#718495]/35 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-[13px] text-[#141937] font-poppins">
                                    <Info className="w-4 h-4 text-[#718495] shrink-0 mt-0.5" />
                                    <p>
                                        <strong>[BQ 2.1]</strong> Data warna pada periode ini
                                        seluruhnya berlabel <code>Unknown</code>. Lengkapi kolom
                                        warna pada halaman Produk &amp; Stok agar analisis warna
                                        lebih detail.
                                    </p>
                                </div>
                            )}

                            {hasEnoughComboVariation && lowestCombos.length > 0 ? (
                                <div className="rounded-[14px] bg-[#FDF7E7] border border-[#A99F44]/45 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-[13px] text-[#4E4612] font-poppins">
                                    <AlertTriangle className="w-4 h-4 text-[#A99F44] shrink-0 mt-0.5" />
                                    <p>
                                        <strong>
                                            [BQ 2.2] Kombinasi Penjualan Terendah ({minComboQty}{' '}
                                            pcs):
                                        </strong>{' '}
                                        {lowestCombos.map((c, idx) => (
                                            <span key={`${c.size}-${c.color}`}>
                                                <strong>
                                                    {c.size} - {c.color}
                                                </strong>
                                                {idx < lowestCombos.length - 1 ? ', ' : ''}
                                            </span>
                                        ))}
                                        . Pertimbangkan untuk membatasi stok awal variasi ini pada
                                        batch berikutnya.
                                    </p>
                                </div>
                            ) : (
                                <div className="rounded-[14px] bg-[#EEF3F8] border border-[#718495]/35 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-[13px] text-[#141937] font-poppins">
                                    <Info className="w-4 h-4 text-[#718495] shrink-0 mt-0.5" />
                                    <p>
                                        <strong>[BQ 2.2]</strong> Belum cukup variasi kombinasi
                                        warna untuk menentukan penjualan terendah.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                            <ColorDonutChart
                                data={colorDistribution}
                                totalPcs={kpis.totalPcs}
                                selectedBatch={effectiveBatch}
                            />
                            <SizeColorHeatmap
                                heatmap={heatmap}
                                selectedBatch={effectiveBatch}
                            />
                        </div>
                    </section>

                    <section className="space-y-4">
                        <h2 className="font-poppins text-base sm:text-lg font-semibold text-[#141937]">
                            3. Ringkasan Tren Antar Batch (Batch-over-Batch)
                        </h2>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                            <BatchRevenueBarChart data={batchSummary} />
                            <BatchPcsLineChart data={batchSummary} />
                        </div>

                        <div className="bg-white rounded-[18px] p-5 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D3D1CE]">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {[
                                        { key: 'summary', label: 'Ringkasan per Batch' },
                                        { key: 'combos', label: 'Urutan Kombinasi Terendah' },
                                        {
                                            key: 'transactions',
                                            label: `Data Transaksi (${filteredRows.length})`,
                                        },
                                    ].map((tab) => (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() => setActiveTab(tab.key)}
                                            className={`font-poppins px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                                                activeTab === tab.key
                                                    ? 'bg-[#141937] text-white'
                                                    : 'bg-[#E1E1D9]/65 text-[#090F15] hover:bg-[#E1E1D9]'
                                            }`}
                                        >
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>

                                <button
                                    type="button"
                                    onClick={handleDownloadCsv}
                                    className="font-poppins h-[34px] rounded-[9px] bg-[#141937] text-white px-3.5 text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity self-start sm:self-auto cursor-pointer"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Unduh CSV</span>
                                </button>
                            </div>

                            {activeTab === 'summary' && (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left font-poppins text-xs">
                                        <thead>
                                            <tr className="border-b border-[#D3D1CE] text-[#8C8E8D]">
                                                <th className="py-2.5 pr-4 font-medium">Batch</th>
                                                <th className="py-2.5 px-4 font-medium text-right">
                                                    Total Terjual
                                                </th>
                                                <th className="py-2.5 px-4 font-medium text-right">
                                                    Total Pendapatan
                                                </th>
                                                <th className="py-2.5 pl-4 font-medium text-right">
                                                    Ukuran Terlaris
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {batchSummary.map((b) => (
                                                <tr
                                                    key={b.batch}
                                                    className="border-b border-[#E1E1D9]/60 last:border-none"
                                                >
                                                    <td className="py-2.5 pr-4 font-medium text-[#141937]">
                                                        {b.batch}
                                                    </td>
                                                    <td className="py-2.5 px-4 text-right">
                                                        {b.totalPcs} pcs
                                                    </td>
                                                    <td className="py-2.5 px-4 text-right font-medium">
                                                        {formatRupiah(b.totalRevenue)}
                                                    </td>
                                                    <td className="py-2.5 pl-4 text-right">
                                                        {b.topSize}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {activeTab === 'combos' && (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left font-poppins text-xs">
                                        <thead>
                                            <tr className="border-b border-[#D3D1CE] text-[#8C8E8D]">
                                                <th className="py-2.5 pr-4 font-medium">
                                                    Kombinasi Ukuran – Warna
                                                </th>
                                                <th className="py-2.5 px-4 font-medium text-right">
                                                    Terjual
                                                </th>
                                                <th className="py-2.5 pl-4 font-medium text-right">
                                                    Pendapatan
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {combinations.map((combo) => (
                                                <tr
                                                    key={`${combo.size}-${combo.color}`}
                                                    className="border-b border-[#E1E1D9]/60 last:border-none"
                                                >
                                                    <td className="py-2.5 pr-4 font-medium text-[#141937]">
                                                        {combo.size} - {combo.color}
                                                    </td>
                                                    <td className="py-2.5 px-4 text-right">
                                                        {combo.quantity} pcs
                                                    </td>
                                                    <td className="py-2.5 pl-4 text-right">
                                                        {formatRupiah(combo.revenue)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {activeTab === 'transactions' && (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left font-poppins text-xs">
                                        <thead>
                                            <tr className="border-b border-[#D3D1CE] text-[#8C8E8D]">
                                                <th className="py-2.5 pr-3 font-medium">ID</th>
                                                <th className="py-2.5 px-3 font-medium">Batch</th>
                                                <th className="py-2.5 px-3 font-medium">Produk</th>
                                                <th className="py-2.5 px-3 font-medium">Varian</th>
                                                <th className="py-2.5 px-3 font-medium text-right">
                                                    Qty
                                                </th>
                                                <th className="py-2.5 px-3 font-medium text-right">
                                                    Subtotal
                                                </th>
                                                <th className="py-2.5 pl-3 font-medium text-right">
                                                    Status
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredRows.map((row, index) => (
                                                <tr
                                                    key={`${row.orderId || row.id || index}-${index}`}
                                                    className="border-b border-[#E1E1D9]/60 last:border-none"
                                                >
                                                    <td className="py-2.5 pr-3 font-medium text-[#141937]">
                                                        {row.orderId || row.id || '-'}
                                                    </td>
                                                    <td className="py-2.5 px-3">{row.batch || '-'}</td>
                                                    <td className="py-2.5 px-3">
                                                        {row.productName || row.name || '-'}
                                                    </td>
                                                    <td className="py-2.5 px-3">
                                                        {[row.size, row.color].filter(Boolean).join(' / ') || '-'}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right">
                                                        {row.quantity ?? row.qty ?? 0}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right font-medium">
                                                        {formatRupiah(row.subtotal ?? row.revenue ?? 0)}
                                                    </td>
                                                    <td className="py-2.5 pl-3 text-right">
                                                        {row.status || row.rawStatus || '-'}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </section>
                </>
            )}

            <ModalCatatPesanan
                isOpen={showCatatModal}
                onClose={() => setShowCatatModal(false)}
                onConfirmPayment={handleConfirmPayment}
                onInputResi={handleInputResi}
                onMarkCompleted={handleMarkCompleted}
                onOpenOngkir={(order) => setSelectedOrderForOngkir(order)}
            />

            <ModalInputOngkir
                order={selectedOrderForOngkir}
                onClose={() => setSelectedOrderForOngkir(null)}
            />
        </div>
    );
}