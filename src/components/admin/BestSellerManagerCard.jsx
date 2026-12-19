import { useEffect, useMemo, useState } from 'react';
import {
    Sparkles,
    SlidersHorizontal,
    Check,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Loader2,
    AlertCircle,
    ExternalLink,
} from 'lucide-react';
import { useOrders } from '../../context/OrderContext';
import { getErrorMessage } from '../../utils/api';
import { formatRupiah } from '../../utils/helpers';
import {
    fetchBestSellersApi,
    saveBestSellersConfigApi,
} from '../../utils/productApi';

const SOURCE_LABELS = {
    current_month: 'Berdasarkan penjualan terbanyak bulan ini',
    all_time: 'Berdasarkan penjualan terbanyak keseluruhan (belum ada penjualan bulan ini)',
    catalog_fallback: 'Belum ada data penjualan, menampilkan produk aktif yang tersedia',
};

export default function BestSellerManagerCard() {
    const { products } = useOrders();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const [mode, setMode] = useState('auto');
    const [selectedIds, setSelectedIds] = useState([]);
    const [serverState, setServerState] = useState(null);

    useEffect(() => {
        let active = true;
        fetchBestSellersApi()
            .then((res) => {
                if (!active) return;
                setServerState(res);
                setMode(res.mode);
                setSelectedIds(
                    res.manualProductIds.length > 0
                        ? res.manualProductIds
                        : res.products.map((p) => String(p.id)).slice(0, 3)
                );
                setErrorMsg('');
            })
            .catch((err) => {
                if (!active) return;
                setErrorMsg(getErrorMessage(err));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const activeProducts = useMemo(
        () => products.filter((p) => p.publishStatus !== 'Arsip'),
        [products]
    );

    const rankingById = useMemo(() => {
        const map = new Map();
        for (const row of serverState?.autoRanking || []) {
            map.set(String(row.productId), row);
        }
        return map;
    }, [serverState]);

    const productById = useMemo(() => {
        const map = new Map();
        for (const p of activeProducts) {
            map.set(String(p.id), p);
        }
        return map;
    }, [activeProducts]);

    const previewProducts = useMemo(() => {
        if (mode === 'manual') {
            return selectedIds.map((id) => productById.get(String(id))).filter(Boolean);
        }
        const rankedIds = (serverState?.autoRanking || []).slice(0, 3).map((r) => String(r.productId));
        const fromRanking = rankedIds.map((id) => productById.get(id)).filter(Boolean);
        if (fromRanking.length > 0) return fromRanking;
        return serverState?.products || activeProducts.slice(0, 3);
    }, [mode, selectedIds, productById, serverState, activeProducts]);

    const hasUnsavedChanges = useMemo(() => {
        if (!serverState) return false;
        if (mode !== serverState.mode) return true;
        if (mode === 'manual') {
            const saved = serverState.manualProductIds || [];
            if (saved.length !== selectedIds.length) return true;
            return saved.some((id, idx) => String(id) !== String(selectedIds[idx]));
        }
        return false;
    }, [mode, selectedIds, serverState]);

    const toggleProduct = (rawId) => {
        const id = String(rawId);
        setSuccessMsg('');
        setErrorMsg('');
        setSelectedIds((prev) => {
            if (prev.includes(id)) {
                return prev.filter((item) => item !== id);
            }
            if (prev.length >= 3) {
                return [...prev.slice(1), id];
            }
            return [...prev, id];
        });
    };

    const moveSelected = (index, direction) => {
        const target = index + direction;
        setSelectedIds((prev) => {
            if (target < 0 || target >= prev.length) return prev;
            const copy = [...prev];
            [copy[index], copy[target]] = [copy[target], copy[index]];
            return copy;
        });
        setSuccessMsg('');
    };

    const handleSave = async () => {
        if (saving) return;
        if (mode === 'manual' && selectedIds.length === 0) {
            setErrorMsg('Pilih minimal 1 produk (maksimal 3) untuk ditampilkan di Beranda.');
            return;
        }
        setSaving(true);
        setErrorMsg('');
        setSuccessMsg('');
        try {
            const updated = await saveBestSellersConfigApi({
                mode,
                productIds: mode === 'manual' ? selectedIds : [],
            });
            setServerState(updated);
            setMode(updated.mode);
            if (updated.mode === 'manual') {
                setSelectedIds(updated.manualProductIds);
            }
            setSuccessMsg(
                updated.mode === 'auto'
                    ? 'Mode Otomatis aktif! "Terlaris Bulan Ini" kini mengikuti hasil analisis penjualan.'
                    : 'Pilihan produk "Terlaris Bulan Ini" berhasil disimpan dan langsung tampil di Beranda.'
            );
        } catch (err) {
            setErrorMsg(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="bg-white rounded-[20px] p-5 sm:p-6 space-y-5 border border-black/10">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E1E1D9] pb-4">
                <div className="font-poppins">
                    <h2 className="text-base sm:text-lg font-semibold text-[#141937]">
                        Atur &ldquo;Terlaris Bulan Ini&rdquo; di Halaman Depan
                    </h2>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                        Tentukan apakah 3 produk terlaris di Beranda dipilih otomatis dari data
                        penjualan atau dipilih sendiri oleh admin.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                        href="/"
                        target="_blank"
                        rel="noreferrer"
                        className="font-poppins h-[36px] px-3.5 rounded-full border border-[#D3D1CE] text-[#141937] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#F5F5F4] transition-colors"
                    >
                        <span>Lihat Beranda</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving || loading}
                        className="font-poppins h-[36px] px-4 rounded-full bg-[#141937] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                    >
                        {saving ? (
                            <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Menyimpan...</span>
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                    {hasUnsavedChanges ? 'Simpan Pengaturan*' : 'Simpan Pengaturan'}
                                </span>
                            </>
                        )}
                    </button>
                </div>
            </div>

            {errorMsg && (
                <div className="rounded-[12px] bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-poppins text-red-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                </div>
            )}

            {successMsg && (
                <div className="rounded-[12px] bg-[#EEF5EE] border border-[#578A56]/40 px-3.5 py-2.5 text-xs font-poppins text-[#1E3A1E] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#578A56] shrink-0" />
                    <span>{successMsg}</span>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                    type="button"
                    onClick={() => {
                        setMode('auto');
                        setSuccessMsg('');
                        setErrorMsg('');
                    }}
                    className={`text-left rounded-[14px] p-4 border transition-all cursor-pointer font-poppins ${
                        mode === 'auto'
                            ? 'border-[#141937] bg-[#141937]/5 ring-1 ring-[#141937]'
                            : 'border-[#D3D1CE] bg-white hover:border-[#141937]/50'
                    }`}
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#141937]">
                            <Sparkles className="w-4 h-4 text-[#578A56]" />
                            Otomatis (Analisis Penjualan)
                        </span>
                        {mode === 'auto' && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#141937] text-white">
                                Aktif
                            </span>
                        )}
                    </div>
                    <p className="text-[11.5px] text-[#6B7280] mt-1.5 leading-relaxed">
                        Sistem otomatis menampilkan 3 produk dengan penjualan terbanyak bulan ini
                        {serverState?.monthLabel ? ` (${serverState.monthLabel})` : ''}.
                    </p>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setMode('manual');
                        setSuccessMsg('');
                        setErrorMsg('');
                        if (selectedIds.length === 0 && previewProducts.length > 0) {
                            setSelectedIds(previewProducts.map((p) => String(p.id)).slice(0, 3));
                        }
                    }}
                    className={`text-left rounded-[14px] p-4 border transition-all cursor-pointer font-poppins ${
                        mode === 'manual'
                            ? 'border-[#141937] bg-[#141937]/5 ring-1 ring-[#141937]'
                            : 'border-[#D3D1CE] bg-white hover:border-[#141937]/50'
                    }`}
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#141937]">
                            <SlidersHorizontal className="w-4 h-4 text-[#718495]" />
                            Pilih Manual oleh Admin
                        </span>
                        {mode === 'manual' && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#141937] text-white">
                                Aktif
                            </span>
                        )}
                    </div>
                    <p className="text-[11.5px] text-[#6B7280] mt-1.5 leading-relaxed">
                        Admin bebas memilih hingga 3 produk (dan mengatur urutannya) untuk ditampilkan
                        di bagian Terlaris Bulan Ini.
                    </p>
                </button>
            </div>

            {loading ? (
                <div className="py-8 text-center font-poppins text-xs text-[#8C8E8D]">
                    Memuat data produk terlaris...
                </div>
            ) : (
                <>
                    <div className="rounded-[15px] bg-[#F8F8F5] border border-[#E1E1D9] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-poppins">
                            <p className="text-xs font-semibold text-[#141937]">
                                Preview Tampil di Halaman Depan ({previewProducts.length}/3 Produk)
                            </p>
                            {mode === 'auto' && serverState?.autoSource && (
                                <span className="text-[11px] text-[#578A56] font-medium">
                                    {SOURCE_LABELS[serverState.autoSource] || ''}
                                </span>
                            )}
                        </div>

                        {previewProducts.length === 0 ? (
                            <p className="text-xs text-[#8C8E8D] font-poppins py-3">
                                Belum ada produk yang dipilih.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {previewProducts.map((prod, idx) => {
                                    const stat = rankingById.get(String(prod.id));
                                    const totalStock = Object.values(prod.variants || {}).reduce(
                                        (sum, s) => sum + (Number(s) || 0),
                                        0
                                    );
                                    return (
                                        <div
                                            key={prod.id}
                                            className="rounded-[12px] bg-white border border-[#E1E1D9] p-3 flex items-center gap-3"
                                        >
                                            <div className="w-14 h-14 rounded-[10px] bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center">
                                                {prod.image ? (
                                                    <img
                                                        src={prod.image}
                                                        alt={prod.name}
                                                        className="w-full h-full object-contain"
                                                    />
                                                ) : (
                                                    <span className="text-[10px] text-[#8C8E8D]">
                                                        Foto
                                                    </span>
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1 font-poppins">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="px-1.5 py-0.5 rounded bg-[#141937] text-white text-[10px] font-semibold">
                                                        #{idx + 1}
                                                    </span>
                                                    <span
                                                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-medium ${
                                                            totalStock > 0
                                                                ? 'bg-[#EEF5EE] text-[#1E3A1E]'
                                                                : 'bg-[#F3F4F6] text-[#6B7280]'
                                                        }`}
                                                    >
                                                        {totalStock > 0
                                                            ? `Stok ${totalStock}`
                                                            : 'Habis'}
                                                    </span>
                                                </div>
                                                <p className="text-xs font-semibold text-[#090F15] truncate mt-1">
                                                    {prod.name}
                                                </p>
                                                <p className="text-[11px] text-[#6B7280]">
                                                    {formatRupiah(prod.price)}
                                                    {stat && stat.totalQty > 0
                                                        ? ` • ${
                                                              stat.currentMonthQty > 0
                                                                  ? `${stat.currentMonthQty} pcs bulan ini`
                                                                  : `${stat.totalQty} pcs terjual`
                                                          }`
                                                        : ''}
                                                </p>

                                                {mode === 'manual' && (
                                                    <div className="flex items-center gap-1 mt-1.5">
                                                        <button
                                                            type="button"
                                                            disabled={idx === 0}
                                                            onClick={() => moveSelected(idx, -1)}
                                                            title="Geser ke kiri"
                                                            className="w-6 h-6 rounded-full bg-[#E1E1D9]/70 text-[#141937] inline-flex items-center justify-center hover:bg-[#E1E1D9] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                                                        >
                                                            <ArrowLeft className="w-3 h-3" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                idx === previewProducts.length - 1
                                                            }
                                                            onClick={() => moveSelected(idx, 1)}
                                                            title="Geser ke kanan"
                                                            className="w-6 h-6 rounded-full bg-[#E1E1D9]/70 text-[#141937] inline-flex items-center justify-center hover:bg-[#E1E1D9] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                                                        >
                                                            <ArrowRight className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {mode === 'manual' && (
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 font-poppins">
                                <p className="text-xs font-medium text-[#141937]">
                                    Pilih Produk Katalog ({selectedIds.length}/3 terpilih):
                                </p>
                                <span className="text-[11px] text-[#8C8E8D]">
                                    Klik tombol produk untuk menambahkan atau membatalkan pilihan
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[340px] overflow-y-auto pr-1">
                                {activeProducts.map((prod) => {
                                    const pid = String(prod.id);
                                    const selectedIdx = selectedIds.indexOf(pid);
                                    const isSelected = selectedIdx !== -1;
                                    const stat = rankingById.get(pid);
                                    const totalStock = Object.values(prod.variants || {}).reduce(
                                        (sum, s) => sum + (Number(s) || 0),
                                        0
                                    );

                                    return (
                                        <button
                                            key={pid}
                                            type="button"
                                            onClick={() => toggleProduct(pid)}
                                            className={`text-left rounded-[12px] p-2.5 border flex items-center gap-2.5 transition-all cursor-pointer font-poppins ${
                                                isSelected
                                                    ? 'border-[#141937] bg-[#141937]/5'
                                                    : 'border-[#E1E1D9] bg-white hover:border-[#718495]'
                                            }`}
                                        >
                                            <div className="w-11 h-11 rounded-[8px] bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center">
                                                {prod.image ? (
                                                    <img
                                                        src={prod.image}
                                                        alt={prod.name}
                                                        className="w-full h-full object-contain"
                                                    />
                                                ) : (
                                                    <span className="text-[9px] text-[#8C8E8D]">
                                                        Foto
                                                    </span>
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs font-semibold text-[#090F15] truncate">
                                                    {prod.name}
                                                </p>
                                                <p className="text-[10.5px] text-[#6B7280] truncate">
                                                    {formatRupiah(prod.price)} •{' '}
                                                    {totalStock > 0
                                                        ? `Stok ${totalStock}`
                                                        : 'Habis'}
                                                    {stat && stat.totalQty > 0
                                                        ? ` • ${stat.totalQty} terjual`
                                                        : ''}
                                                </p>
                                            </div>

                                            <span
                                                className={`shrink-0 h-7 px-2.5 rounded-full text-[10.5px] font-medium inline-flex items-center gap-1 ${
                                                    isSelected
                                                        ? 'bg-[#141937] text-white'
                                                        : 'bg-[#E1E1D9]/70 text-[#141937]'
                                                }`}
                                            >
                                                {isSelected ? (
                                                    <>
                                                        <Check className="w-3 h-3" />
                                                        <span>#{selectedIdx + 1}</span>
                                                    </>
                                                ) : (
                                                    <span>Pilih</span>
                                                )}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
