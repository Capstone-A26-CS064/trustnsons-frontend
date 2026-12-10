import { useEffect, useMemo, useState } from 'react';
import {
    Plus,
    Search,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Trash2,
} from 'lucide-react';
import { useOrders } from '../../context/OrderContext';
import { formatRupiah } from '../../utils/helpers';
import { getErrorMessage } from '../../utils/api';
import ModalProduk from '../../components/admin/ModalProduk';

const STATUS_BADGE = {
    Tersedia: 'bg-[#578A56] text-white',
    Menipis: 'bg-[#A99F44] text-white',
    Habis: 'bg-[#D3D1CE] text-white',
};

function getProductStatus(variants = {}) {
    const counts = ['S', 'M', 'L', 'XL'].map((s) => Number(variants[s] ?? 0));
    const total = counts.reduce((sum, n) => sum + n, 0);
    if (total === 0) return 'Habis';
    const lowSizes = counts.filter((n) => n <= 2).length;
    if (total <= 6 || lowSizes >= 2) return 'Menipis';
    return 'Tersedia';
}

export default function ProductsPage() {
    const { allProducts: products, refreshProducts, saveProduct, deleteProduct } = useOrders();

    // Setelah login, muat ulang agar produk arsip ikut tampil
    useEffect(() => {
        refreshProducts();
    }, [refreshProducts]);

    const [statusFilter, setStatusFilter] = useState('Semua');
    const [categoryFilter, setCategoryFilter] = useState('Semua Kategori');
    const [searchQuery, setSearchQuery] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);

    const enrichedProducts = useMemo(
        () =>
            products.map((prod) => ({
                ...prod,
                sku: prod.sku,
                stockStatus: getProductStatus(prod.variants),
            })),
        [products]
    );

    const categories = useMemo(() => {
        const unique = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
        return ['Semua Kategori', ...unique];
    }, [products]);

    const countByStatus = (st) =>
        enrichedProducts.filter((p) => p.stockStatus === st).length;

    const TABS = [
        { key: 'Semua', label: `Semua (${enrichedProducts.length})` },
        { key: 'Tersedia', label: `Tersedia (${countByStatus('Tersedia')})` },
        { key: 'Menipis', label: `Menipis (${countByStatus('Menipis')})` },
        { key: 'Habis', label: `Habis (${countByStatus('Habis')})` },
    ];

    const filteredProducts = enrichedProducts.filter((prod) => {
        const matchStatus = statusFilter === 'Semua' || prod.stockStatus === statusFilter;
        const matchCategory =
            categoryFilter === 'Semua Kategori' || prod.category === categoryFilter;
        const q = searchQuery.toLowerCase().trim();
        const matchSearch =
            !q ||
            prod.name.toLowerCase().includes(q) ||
            prod.sku.toLowerCase().includes(q);
        return matchStatus && matchCategory && matchSearch;
    });

    const handleOpenAdd = () => {
        setEditingProduct(null);
        setModalOpen(true);
    };

    const handleOpenEdit = (prod) => {
        setEditingProduct(prod);
        setModalOpen(true);
    };

    const handleSaveProduct = async (savedProduct) => {
        try {
            await saveProduct(savedProduct, editingProduct?.id);
            return true;
        } catch (error) {
            alert(getErrorMessage(error));
            return false;
        }
    };

    const handleDeleteProduct = async (prod) => {
        const confirmed = window.confirm(
            `Hapus produk "${prod.name}" dari daftar katalog?`
        );
        if (!confirmed) return;
        try {
            await deleteProduct(prod.id);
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
                        Produk &amp; Stok
                    </h1>
                    <p className="text-sm text-black font-light mt-1">
                        Kelola katalog produk, harga, dan ketersediaan stok per ukuran.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleOpenAdd}
                    className="font-poppins h-[39px] rounded-[9px] bg-[#718495] text-white px-4 text-[13.5px] font-normal inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer self-start sm:self-auto"
                >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Produk</span>
                </button>
            </div>

            {/* Filter Bar Pill Putih */}
            <div className="bg-white rounded-[24px] xl:rounded-full p-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                {/* Tab Status */}
                <div className="flex flex-wrap items-center gap-1">
                    {TABS.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setStatusFilter(tab.key)}
                            className={`font-poppins px-3.5 py-2 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${statusFilter === tab.key
                                    ? 'bg-[#141A3A] text-white'
                                    : 'text-black hover:bg-[#E1E1D9]/60'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Search & Filter Kategori */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                    <div className="relative flex-1 sm:w-[205px]">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari Nama Produk..."
                            className="font-poppins w-full h-[40px] rounded-full border border-[#D3D1CE] pl-3.5 pr-9 text-[13px] font-medium text-black placeholder:text-[#8C8E8D] focus:outline-none focus:border-[#141A3A]"
                        />
                        <Search className="w-4 h-4 text-[#8C8E8D] absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>

                    <div className="relative">
                        <select
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className="font-poppins h-[40px] rounded-full border border-[#D3D1CE] pl-3.5 pr-9 text-[13px] font-medium text-black bg-white appearance-none cursor-pointer focus:outline-none"
                        >
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none w-4 h-4 text-black absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                </div>
            </div>

            {/* Tabel Produk & Stok */}
            <div className="bg-white rounded-[20px] p-5">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[780px]">
                        <thead>
                            <tr className="border-b border-[#D3D1CE] font-poppins text-[11.7px] font-medium text-[#090F15]">
                                <th className="py-2.5 pr-4 w-[240px]">Produk</th>
                                <th className="py-2.5 pr-4 w-[115px]">Kategori</th>
                                <th className="py-2.5 pr-4 w-[115px]">Harga</th>
                                <th className="py-2.5 pr-4 w-[210px]">Stok per Ukuran</th>
                                <th className="py-2.5 pr-4 w-[110px]">Status</th>
                                <th className="py-2.5 text-right w-[110px]">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D3D1CE]">
                            {filteredProducts.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="py-12 text-center font-poppins text-sm text-[#8C8E8D]"
                                    >
                                        Tidak ada produk yang cocok dengan filter pencarian.
                                    </td>
                                </tr>
                            ) : (
                                filteredProducts.map((prod) => (
                                    <tr key={prod.id} className="align-middle">
                                        {/* Kolom Produk */}
                                        <td className="py-3.5 pr-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-[68px] h-[68px] rounded-[10px] border border-[#8C8E8D] p-[5px] shrink-0 bg-white">
                                                    <img
                                                        src={prod.image}
                                                        alt={prod.name}
                                                        className="w-full h-full rounded-[6px] object-cover bg-[#F5F5F4]"
                                                    />
                                                </div>
                                                <div className="min-w-0 font-poppins">
                                                    <p className="text-[12px] font-medium text-[#090F15] leading-snug truncate">
                                                        {prod.name}
                                                    </p>
                                                    <p className="text-[9px] text-[#8C8E8D] mt-1">
                                                        {prod.sku}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Kategori */}
                                        <td className="py-3.5 pr-4 text-[12.7px] text-[#090F15]">
                                            {prod.category}
                                        </td>

                                        {/* Harga */}
                                        <td className="py-3.5 pr-4 text-[12.7px] text-[#090F15]">
                                            {formatRupiah(prod.price)}
                                        </td>

                                        {/* Stok per Ukuran (S, M, L, XL) */}
                                        <td className="py-3.5 pr-4">
                                            <div className="flex items-center gap-2">
                                                {['S', 'M', 'L', 'XL'].map((size) => {
                                                    const qty = Number(prod.variants?.[size] ?? 0);
                                                    const isLow = qty <= 2;
                                                    return (
                                                        <span
                                                            key={size}
                                                            title={`Ukuran ${size}: ${qty} pcs`}
                                                            className={`font-poppins inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[11.5px] font-bold text-white min-w-[34px] ${isLow ? 'bg-[#A60F0F]' : 'bg-[#718495]'
                                                                }`}
                                                        >
                                                            {size}:{qty}
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        </td>

                                        {/* Status */}
                                        <td className="py-3.5 pr-4">
                                            <span
                                                className={`font-poppins inline-flex items-center justify-center px-3 py-0.5 rounded-full text-[12px] font-bold ${STATUS_BADGE[prod.stockStatus]
                                                    }`}
                                            >
                                                {prod.stockStatus}
                                            </span>
                                        </td>

                                        {/* Aksi: Edit & Hapus */}
                                        <td className="py-3.5">
                                            <div className="flex items-center justify-end gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenEdit(prod)}
                                                    className="font-poppins px-3 py-0.5 rounded-full border border-black text-[12px] text-[#090F15] hover:bg-[#141937] hover:text-white hover:border-[#141937] transition-colors cursor-pointer"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteProduct(prod)}
                                                    className="text-[#A60F0F] hover:opacity-70 transition-opacity cursor-pointer"
                                                    title="Hapus produk"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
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

            {/* Modal Tambah / Edit Produk */}
            <ModalProduk
                isOpen={modalOpen}
                initialProduct={editingProduct}
                onClose={() => setModalOpen(false)}
                onSave={handleSaveProduct}
            />
        </div>
    );
}