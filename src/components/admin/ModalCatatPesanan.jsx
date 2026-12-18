import { useEffect, useRef, useState } from 'react';
import { X, ChevronDown, Minus, Plus, Trash2, Check } from 'lucide-react';
import { useOrders } from '../../context/OrderContext';
import { getErrorMessage } from '../../utils/api';
import { inferColorFromName } from '../../utils/productApi';
import { formatRupiah } from '../../utils/helpers';
import DraggableModal from '../common/DraggableModal';

const COLOR_SUGGESTIONS = ['Hitam', 'Putih', 'Navy', 'Abu-abu', 'Cream'];

const getVariantStock = (product, size) => {
    if (!product || !size) return 0;
    const raw = product.variants?.[size];
    if (raw === undefined || raw === null) return Number.POSITIVE_INFINITY;
    return Math.max(0, Number(raw) || 0);
};

const getFirstAvailableSize = (product) => {
    if (!product) return '';
    const sizes = product.sizes || ['S', 'M', 'L', 'XL'];
    return sizes.find((s) => getVariantStock(product, s) > 0) || sizes[0] || 'S';
};

const buildDefaultRows = (products = []) => {
    const firstProd =
        products.find((p) =>
            (p.sizes || ['S', 'M', 'L', 'XL']).some((s) => getVariantStock(p, s) > 0)
        ) || products[0];

    if (!firstProd) {
        return [
            { productId: '', size: '', color: '', qty: 0 },
            { productId: '', size: '', color: '', qty: 0 },
        ];
    }

    const firstSize = getFirstAvailableSize(firstProd);
    const firstStock = getVariantStock(firstProd, firstSize);

    return [
        {
            productId: firstProd.id,
            size: firstSize,
            color: inferColorFromName(firstProd.name, firstProd.color),
            qty: firstStock > 0 ? 1 : 0,
        },
        { productId: '', size: '', color: '', qty: 0 },
    ];
};

export default function ModalCatatPesanan({ isOpen, onClose }) {
    const { products, createManualOrder } = useOrders();

    const [customerName, setCustomerName] = useState('');
    const [whatsapp, setWhatsapp] = useState('');
    const [source, setSource] = useState('WhatsApp');
    const [isPaid, setIsPaid] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [rows, setRows] = useState(() => buildDefaultRows(products));

    const prevOpenRef = useRef(false);

    useEffect(() => {
        if (isOpen && !prevOpenRef.current) {
            setError('');
            setCustomerName('');
            setWhatsapp('');
            setSource('WhatsApp');
            setIsPaid(true);
            setRows(buildDefaultRows(products));
        } else if (
            isOpen &&
            products.length > 0 &&
            rows.every((r) => !r.productId)
        ) {
            setRows(buildDefaultRows(products));
        }
        prevOpenRef.current = isOpen;
    }, [isOpen, products, rows]);

    const getMaxQtyForRow = (rowsList, rowIndex, productId, size) => {
        if (!productId || !size) return 0;
        const prod = products.find((p) => p.id === productId);
        const totalStock = getVariantStock(prod, size);
        if (!Number.isFinite(totalStock)) return Number.POSITIVE_INFINITY;

        const usedByOtherRows = rowsList.reduce((sum, r, idx) => {
            if (idx !== rowIndex && r.productId === productId && r.size === size) {
                return sum + (Number(r.qty) || 0);
            }
            return sum;
        }, 0);

        return Math.max(0, totalStock - usedByOtherRows);
    };

    const handleClose = () => {
        if (saving) return;
        setError('');
        setRows(buildDefaultRows(products));
        onClose();
    };

    const updateRow = (index, field, value) => {
        setError('');
        setRows((prev) =>
            prev.map((row, idx) => {
                if (idx !== index) return row;
                const updated = { ...row, [field]: value };

                if (field === 'productId') {
                    if (!value) {
                        return { productId: '', size: '', color: '', qty: 0 };
                    }
                    const selectedProd = products.find((p) => p.id === value);
                    const availSizes = selectedProd?.sizes || ['S', 'M', 'L', 'XL'];
                    const preferredSize =
                        availSizes.includes(updated.size) &&
                        getVariantStock(selectedProd, updated.size) > 0
                            ? updated.size
                            : getFirstAvailableSize(selectedProd);

                    updated.size = preferredSize;
                    updated.color = inferColorFromName(selectedProd?.name, selectedProd?.color);

                    const maxAllowed = getMaxQtyForRow(prev, index, value, preferredSize);
                    if (maxAllowed <= 0) {
                        updated.qty = 0;
                    } else if (updated.qty <= 0) {
                        updated.qty = 1;
                    } else if (updated.qty > maxAllowed) {
                        updated.qty = maxAllowed;
                    }
                }

                if (field === 'size') {
                    if (!value || !updated.productId) {
                        updated.qty = 0;
                    } else {
                        const maxAllowed = getMaxQtyForRow(prev, index, updated.productId, value);
                        if (maxAllowed <= 0) {
                            updated.qty = 0;
                        } else if (updated.qty <= 0) {
                            updated.qty = 1;
                        } else if (updated.qty > maxAllowed) {
                            updated.qty = maxAllowed;
                        }
                    }
                }

                return updated;
            })
        );
    };

    const changeQty = (index, delta) => {
        setError('');
        setRows((prev) =>
            prev.map((row, idx) => {
                if (idx !== index) return row;
                if (!row.productId || !row.size) return { ...row, qty: 0 };

                const maxAllowed = getMaxQtyForRow(prev, index, row.productId, row.size);
                const nextQty = Math.max(0, Math.min(maxAllowed, row.qty + delta));
                return { ...row, qty: nextQty };
            })
        );
    };

    const removeRow = (index) => {
        setRows((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev));
    };

    const addRow = () => {
        setRows((prev) => [...prev, { productId: '', size: '', color: '', qty: 0 }]);
    };

    const getRowSubtotal = (row) => {
        const prod = products.find((p) => p.id === row.productId);
        if (!prod || row.qty <= 0) return 0;
        return prod.price * row.qty;
    };

    const totalHarga = rows.reduce((sum, r) => sum + getRowSubtotal(r), 0);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        setError('');

        const activeRows = rows.filter((r) => r.productId && r.size && r.qty > 0);
        const invalidColorRow = activeRows.find((r) => {
            const c = String(r.color || '').trim();
            return !c || c.toLowerCase() === 'unknown';
        });
        if (invalidColorRow) {
            setError('Warna produk wajib diisi (tidak boleh kosong atau Unknown) pada setiap baris pesanan.');
            return;
        }

        const requestedByVariant = {};
        for (const r of activeRows) {
            const key = `${r.productId}::${r.size}`;
            requestedByVariant[key] = (requestedByVariant[key] || 0) + r.qty;
            const prod = products.find((p) => p.id === r.productId);
            const stock = getVariantStock(prod, r.size);
            if (requestedByVariant[key] > stock) {
                setError(
                    `Stok ${prod?.name || 'produk'} ukuran ${r.size} hanya tersisa ${stock} pcs.`
                );
                return;
            }
        }

        const validItems = activeRows
            .map((r) => {
                const prod = products.find((p) => p.id === r.productId);
                if (!prod) return null;
                return {
                    id: prod.id,
                    variantId: prod.variantIds?.[r.size] ?? null,
                    name: prod.name,
                    batchName: prod.batchName || 'Batch 1',
                    color: String(r.color).trim(),
                    image: prod.image,
                    size: r.size,
                    qty: r.qty,
                    price: prod.price,
                };
            })
            .filter(Boolean);

        if (!customerName.trim() || validItems.length === 0) {
            setError('Lengkapi nama pelanggan dan minimal 1 produk dengan ukuran serta jumlah > 0.');
            return;
        }

        setSaving(true);
        try {
            await createManualOrder({
                customerName: customerName.trim(),
                whatsapp: whatsapp.trim() || '-',
                source,
                isPaid,
                items: validItems,
            });

            setCustomerName('');
            setWhatsapp('');
            setRows(buildDefaultRows(products));
            onClose();
        } catch (err) {
            setError(err?.response ? getErrorMessage(err) : err?.message || getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <DraggableModal isOpen={isOpen} onClose={handleClose} maxWidth="max-w-[769px]">
            <button
                type="button"
                disabled={saving}
                onClick={handleClose}
                className="absolute right-6 top-6 text-[#8C8E8D] hover:text-black cursor-pointer disabled:opacity-40"
                aria-label="Tutup"
            >
                <X className="w-5 h-5" />
            </button>

            <div
                style={{ touchAction: 'none' }}
                className="font-poppins space-y-1.5 pr-8 cursor-grab active:cursor-grabbing select-none"
            >
                <h2 className="text-2xl sm:text-[36px] font-bold text-black leading-tight">
                    Catat Pesanan Baru
                </h2>
                <p className="text-sm sm:text-[16px] font-normal text-black">
                    Input pesanan dari WhatsApp atau DM. Stok otomatis berkurang saat status Lunas.
                </p>
            </div>

            <hr className="border-black my-5" />

            <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                    <div className="rounded-[10px] bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-poppins text-red-700">
                        {error}
                    </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="font-poppins block text-[15px] font-medium text-black mb-2">
                            Nama Pelanggan
                        </label>
                        <input
                            type="text"
                            required
                            disabled={saving}
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="Nama pelanggan..."
                            className="font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black focus:outline-none focus:border-[#141937] disabled:opacity-60"
                        />
                    </div>

                    <div>
                        <label className="font-poppins block text-[15px] font-medium text-black mb-2">
                            No. WhatsApp
                        </label>
                        <input
                            type="tel"
                            disabled={saving}
                            value={whatsapp}
                            onChange={(e) => setWhatsapp(e.target.value)}
                            placeholder="0812xxxxxxxx"
                            className="font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black focus:outline-none focus:border-[#141937] disabled:opacity-60"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="font-poppins block text-[15px] font-medium text-black mb-2">
                            Sumber Pesanan
                        </label>
                        <div className="relative">
                            <select
                                disabled={saving}
                                value={source}
                                onChange={(e) => setSource(e.target.value)}
                                className="font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] px-3 pr-10 text-sm text-black bg-white appearance-none focus:outline-none focus:border-[#141937] disabled:opacity-60"
                            >
                                <option value="WhatsApp">WhatsApp</option>
                                <option value="Instagram">Instagram</option>
                                <option value="Tiktok">Tiktok</option>
                                <option value="Website">Website</option>
                            </select>
                            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black text-white flex items-center justify-center">
                                <ChevronDown className="w-3.5 h-3.5" />
                            </span>
                        </div>
                    </div>

                    <div>
                        <label className="font-poppins block text-[15px] font-medium text-black mb-2">
                            Status Pembayaran
                        </label>
                        <div className="h-[40px] rounded-full bg-[#E1E1D9] p-1 grid grid-cols-2 items-center">
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => setIsPaid(false)}
                                className={`font-poppins h-full rounded-full text-[13.5px] font-medium transition-colors cursor-pointer disabled:opacity-60 ${!isPaid ? 'bg-[#141937] text-white' : 'text-[#8C8E8D]'
                                    }`}
                            >
                                Menunggu
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => setIsPaid(true)}
                                className={`font-poppins h-full rounded-full text-[13.5px] font-medium transition-colors cursor-pointer px-2 truncate disabled:opacity-60 ${isPaid ? 'bg-[#141937] text-white' : 'text-[#8C8E8D]'
                                    }`}
                            >
                                Lunas (Potong Stok)
                            </button>
                        </div>
                    </div>
                </div>

                <div>
                    <label className="font-poppins block text-[15px] font-medium text-black mb-2.5">
                        Daftar Produk
                    </label>

                    <div className="rounded-[13px] bg-[#E1E1D9] p-4 space-y-3">
                        {rows.map((row, index) => {
                            const selectedProd = products.find((p) => p.id === row.productId);
                            const maxQty = getMaxQtyForRow(rows, index, row.productId, row.size);
                            const canIncrease = Boolean(row.productId && row.size && row.qty < maxQty);
                            const linePrice = getRowSubtotal(row);

                            return (
                                <div
                                    key={index}
                                    className="flex flex-wrap sm:flex-nowrap items-center gap-2.5"
                                >
                                    <div className="relative flex-1 min-w-[180px]">
                                        <select
                                            disabled={saving}
                                            value={row.productId}
                                            onChange={(e) => updateRow(index, 'productId', e.target.value)}
                                            className={`font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] bg-white px-3 pr-9 text-sm font-medium appearance-none focus:outline-none disabled:opacity-60 ${row.productId ? 'text-[#090F15]' : 'text-[#8C8E8D]'
                                                }`}
                                        >
                                            <option value="">Nama Produk</option>
                                            {products.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                    {p.name}
                                                </option>
                                            ))}
                                        </select>
                                        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-black text-white flex items-center justify-center">
                                            <ChevronDown className="w-3 h-3" />
                                        </span>
                                    </div>

                                    <div className="relative w-[105px]">
                                        <select
                                            disabled={saving || !row.productId}
                                            value={row.size}
                                            onChange={(e) => updateRow(index, 'size', e.target.value)}
                                            className={`font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] bg-white px-2.5 pr-7 text-sm font-medium appearance-none focus:outline-none disabled:opacity-60 ${row.size ? 'text-black' : 'text-[#8C8E8D]'
                                                }`}
                                        >
                                            <option value="">Ukuran</option>
                                            {(selectedProd?.sizes || ['S', 'M', 'L', 'XL']).map((sz) => {
                                                const st = selectedProd?.variants?.[sz];
                                                const isOut = st !== undefined && Number(st) <= 0;
                                                return (
                                                    <option key={sz} value={sz} disabled={isOut}>
                                                        {st !== undefined
                                                            ? isOut
                                                                ? `${sz} (Habis)`
                                                                : `${sz} (${st})`
                                                            : sz}
                                                    </option>
                                                );
                                            })}
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-black" />
                                    </div>

                                    <div className="w-[115px]">
                                        <input
                                            type="text"
                                            disabled={saving}
                                            list="tns-color-suggestions"
                                            required={Boolean(row.productId && row.qty > 0)}
                                            value={row.color || ''}
                                            onChange={(e) => updateRow(index, 'color', e.target.value)}
                                            placeholder="Warna*"
                                            className="font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] bg-white px-3 text-sm font-medium text-black placeholder:text-[#8C8E8D] focus:outline-none focus:border-[#141937] disabled:opacity-60"
                                        />
                                    </div>

                                    <div className="h-[40px] w-[110px] rounded-full border border-[#090F15] px-2.5 flex items-center justify-between bg-transparent">
                                        <button
                                            type="button"
                                            disabled={saving || row.qty <= 0}
                                            onClick={() => changeQty(index, -1)}
                                            aria-label="Kurangi jumlah"
                                            className="w-5 h-5 rounded-full bg-[#1A1B16] text-white flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                                        >
                                            <Minus className="w-3 h-3" />
                                        </button>
                                        <span className="text-sm font-bold text-[#1E1E1E]">{row.qty}</span>
                                        <button
                                            type="button"
                                            disabled={saving || !canIncrease}
                                            onClick={() => changeQty(index, 1)}
                                            title={canIncrease ? 'Tambah jumlah' : 'Mencapai batas stok tersedia'}
                                            aria-label="Tambah jumlah"
                                            className="w-5 h-5 rounded-full bg-[#1A1B16] text-white flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                                        >
                                            <Plus className="w-3 h-3" />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-end gap-3 ml-auto sm:w-[155px]">
                                        <span className="font-poppins text-sm sm:text-[15.5px] text-black">
                                            {linePrice > 0 ? `${formatRupiah(linePrice)},00` : 'Rp0'}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={saving}
                                            onClick={() => removeRow(index)}
                                            className="text-[#D32F2F] hover:opacity-75 cursor-pointer disabled:opacity-40"
                                            title="Hapus baris"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}

                        <datalist id="tns-color-suggestions">
                            {COLOR_SUGGESTIONS.map((c) => (
                                <option key={c} value={c} />
                            ))}
                        </datalist>

                        <button
                            type="button"
                            disabled={saving}
                            onClick={addRow}
                            className="font-poppins text-xs font-medium text-black underline cursor-pointer pt-1 disabled:opacity-40"
                        >
                            + Tambah Produk Lain
                        </button>

                        <hr className="border-black my-3" />

                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between font-poppins">
                                <span className="text-[16px] font-medium text-black">Total Harga</span>
                                <span className="text-[16px] font-bold text-black">
                                    {totalHarga > 0 ? `${formatRupiah(totalHarga)},00` : 'Rp0'}
                                </span>
                            </div>
                            {isPaid && (
                                <p className="font-poppins text-xs font-light text-[#578A56] text-right flex items-center justify-end gap-1">
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Stok ukuran terpilih akan otomatis berkurang</span>
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={handleClose}
                        className="font-poppins px-5 py-2 rounded-full border border-[#121934] text-[#121934] text-sm font-medium hover:bg-[#121934]/5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="font-poppins px-6 py-2 rounded-full bg-[#121934] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                    >
                        {saving ? 'Menyimpan...' : 'Simpan Pesanan'}
                    </button>
                </div>
            </form>
        </DraggableModal>
    );
}