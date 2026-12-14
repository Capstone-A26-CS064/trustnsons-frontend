import { useState } from 'react';
import { X, ChevronDown, Minus, Plus, Trash2, Check } from 'lucide-react';
import { useOrders } from '../../context/OrderContext';
import { getErrorMessage } from '../../utils/api';
import { inferColorFromName } from '../../utils/productApi';
import { formatRupiah } from '../../utils/helpers';
import DraggableModal from '../common/DraggableModal';

const COLOR_SUGGESTIONS = ['Hitam', 'Putih', 'Navy', 'Abu-abu', 'Cream'];

const buildDefaultRows = (products = []) => {
    const firstProd = products[0];
    if (!firstProd) {
        return [
            { productId: '', size: '', color: '', qty: 1 },
            { productId: '', size: '', color: '', qty: 0 },
        ];
    }
    const firstSize =
        (firstProd.sizes || ['S', 'M', 'L', 'XL']).find(
            (s) => Number(firstProd.variants?.[s] || 0) > 0
        ) ||
        firstProd.sizes?.[0] ||
        'S';
    return [
        {
            productId: firstProd.id,
            size: firstSize,
            color: inferColorFromName(firstProd.name, firstProd.color),
            qty: 1,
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

    const handleClose = () => {
        setError('');
        setRows(buildDefaultRows(products));
        onClose();
    };

    const updateRow = (index, field, value) => {
        setRows((prev) =>
            prev.map((row, idx) => {
                if (idx !== index) return row;
                const updated = { ...row, [field]: value };
                if (field === 'productId' && value) {
                    const selectedProd = products.find((p) => p.id === value);
                    const availSizes = selectedProd?.sizes || ['S', 'M', 'L', 'XL'];
                    if (!availSizes.includes(updated.size)) {
                        updated.size =
                            availSizes.find((s) => Number(selectedProd?.variants?.[s] || 0) > 0) ||
                            availSizes[0] ||
                            'S';
                    }
                    updated.color = inferColorFromName(selectedProd?.name, selectedProd?.color);
                    if (updated.qty === 0) updated.qty = 1;
                }
                return updated;
            })
        );
    };

    const changeQty = (index, delta) => {
        setRows((prev) =>
            prev.map((row, idx) =>
                idx === index ? { ...row, qty: Math.max(0, row.qty + delta) } : row
            )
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
            handleClose();
        } catch (err) {
            setError(err?.response ? getErrorMessage(err) : err?.message || getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <DraggableModal isOpen={isOpen} onClose={handleClose} maxWidth="max-w-[769px]">
            {/* Tombol Tutup */}
            <button
                type="button"
                onClick={handleClose}
                className="absolute right-6 top-6 text-[#8C8E8D] hover:text-black cursor-pointer"
                aria-label="Tutup"
            >
                <X className="w-5 h-5" />
            </button>

            {/* Header (Area Geser) */}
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
                {/* Baris 1: Nama & WhatsApp */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="font-poppins block text-[15px] font-medium text-black mb-2">
                            Nama Pelanggan
                        </label>
                        <input
                            type="text"
                            required
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="Nama pelanggan..."
                            className="font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black focus:outline-none focus:border-[#141937]"
                        />
                    </div>

                    <div>
                        <label className="font-poppins block text-[15px] font-medium text-black mb-2">
                            No. WhatsApp
                        </label>
                        <input
                            type="tel"
                            value={whatsapp}
                            onChange={(e) => setWhatsapp(e.target.value)}
                            placeholder="0812xxxxxxxx"
                            className="font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black focus:outline-none focus:border-[#141937]"
                        />
                    </div>
                </div>

                {/* Baris 2: Sumber Pesanan & Toggle Status Pembayaran */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="font-poppins block text-[15px] font-medium text-black mb-2">
                            Sumber Pesanan
                        </label>
                        <div className="relative">
                            <select
                                value={source}
                                onChange={(e) => setSource(e.target.value)}
                                className="font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] px-3 pr-10 text-sm text-black bg-white appearance-none focus:outline-none focus:border-[#141937]"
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
                                onClick={() => setIsPaid(false)}
                                className={`font-poppins h-full rounded-full text-[13.5px] font-medium transition-colors cursor-pointer ${!isPaid ? 'bg-[#141937] text-white' : 'text-[#8C8E8D]'
                                    }`}
                            >
                                Menunggu
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsPaid(true)}
                                className={`font-poppins h-full rounded-full text-[13.5px] font-medium transition-colors cursor-pointer px-2 truncate ${isPaid ? 'bg-[#141937] text-white' : 'text-[#8C8E8D]'
                                    }`}
                            >
                                Lunas (Potong Stok)
                            </button>
                        </div>
                    </div>
                </div>

                {/* Daftar Produk */}
                <div>
                    <label className="font-poppins block text-[15px] font-medium text-black mb-2.5">
                        Daftar Produk
                    </label>

                    <div className="rounded-[13px] bg-[#E1E1D9] p-4 space-y-3">
                        {rows.map((row, index) => {
                            const linePrice = getRowSubtotal(row);
                            return (
                                <div
                                    key={index}
                                    className="flex flex-wrap sm:flex-nowrap items-center gap-2.5"
                                >
                                    {/* Dropdown Produk */}
                                    <div className="relative flex-1 min-w-[180px]">
                                        <select
                                            value={row.productId}
                                            onChange={(e) => updateRow(index, 'productId', e.target.value)}
                                            className={`font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] bg-white px-3 pr-9 text-sm font-medium appearance-none focus:outline-none ${row.productId ? 'text-[#090F15]' : 'text-[#8C8E8D]'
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

                                    {/* Dropdown Ukuran */}
                                    <div className="relative w-[105px]">
                                        <select
                                            value={row.size}
                                            onChange={(e) => updateRow(index, 'size', e.target.value)}
                                            className={`font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] bg-white px-2.5 pr-7 text-sm font-medium appearance-none focus:outline-none ${row.size ? 'text-black' : 'text-[#8C8E8D]'
                                                }`}
                                        >
                                            <option value="">Ukuran</option>
                                            {(
                                                products.find((p) => p.id === row.productId)
                                                    ?.sizes || ['S', 'M', 'L', 'XL']
                                            ).map((sz) => {
                                                const st = products.find(
                                                    (p) => p.id === row.productId
                                                )?.variants?.[sz];
                                                return (
                                                    <option key={sz} value={sz}>
                                                        {st !== undefined ? `${sz} (${st})` : sz}
                                                    </option>
                                                );
                                            })}
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-black" />
                                    </div>

                                    {/* Input/Pilih Warna (Wajib) */}
                                    <div className="w-[115px]">
                                        <input
                                            type="text"
                                            list="tns-color-suggestions"
                                            required={Boolean(row.productId && row.qty > 0)}
                                            value={row.color || ''}
                                            onChange={(e) => updateRow(index, 'color', e.target.value)}
                                            placeholder="Warna*"
                                            className="font-poppins w-full h-[40px] rounded-[10px] border border-[#8C8E8D] bg-white px-3 text-sm font-medium text-black placeholder:text-[#8C8E8D] focus:outline-none focus:border-[#141937]"
                                        />
                                    </div>

                                    {/* Stepper Qty */}
                                    <div className="h-[40px] w-[110px] rounded-full border border-[#090F15] px-2.5 flex items-center justify-between bg-transparent">
                                        <button
                                            type="button"
                                            onClick={() => changeQty(index, -1)}
                                            className="w-5 h-5 rounded-full bg-[#1A1B16] text-white flex items-center justify-center cursor-pointer"
                                        >
                                            <Minus className="w-3 h-3" />
                                        </button>
                                        <span className="text-sm font-bold text-[#1E1E1E]">{row.qty}</span>
                                        <button
                                            type="button"
                                            onClick={() => changeQty(index, 1)}
                                            className="w-5 h-5 rounded-full bg-[#1A1B16] text-white flex items-center justify-center cursor-pointer"
                                        >
                                            <Plus className="w-3 h-3" />
                                        </button>
                                    </div>

                                    {/* Subtotal Baris & Hapus */}
                                    <div className="flex items-center justify-end gap-3 ml-auto sm:w-[155px]">
                                        <span className="font-poppins text-sm sm:text-[15.5px] text-black">
                                            {linePrice > 0 ? `${formatRupiah(linePrice)},00` : 'Rp0'}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => removeRow(index)}
                                            className="text-[#D32F2F] hover:opacity-75 cursor-pointer"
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
                            onClick={addRow}
                            className="font-poppins text-xs font-medium text-black underline cursor-pointer pt-1"
                        >
                            + Tambah Produk Lain
                        </button>

                        <hr className="border-black my-3" />

                        {/* Total Harga */}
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

                {/* Tombol Aksi Modal */}
                <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                        type="button"
                        onClick={handleClose}
                        className="font-poppins px-5 py-2 rounded-full border border-[#121934] text-[#121934] text-sm font-medium hover:bg-[#121934]/5 transition-colors cursor-pointer"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="font-poppins px-6 py-2 rounded-full bg-[#121934] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                    >
                        {saving ? 'Menyimpan...' : 'Simpan Pesanan'}
                    </button>
                </div>
            </form>
        </DraggableModal>
    );
}