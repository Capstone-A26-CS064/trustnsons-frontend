import { useEffect, useRef, useState } from 'react';
import { X, ChevronDown, Info, Sparkles, Plus, AlertCircle } from 'lucide-react';
import DraggableModal from '../common/DraggableModal';

const MOCKUP_STORAGE_KEY = 'tns_ai_mockups';
const MAX_RAW_FILE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1000;
const MAX_DATA_URL_LENGTH = 1_500_000;

const EMPTY_FORM = {
    name: '',
    sku: '',
    category: 'Workshirt',
    price: '',
    publishStatus: 'Aktif',
    batchName: 'Batch 1',
    color: '',
    description: '',
    frontImage: '',
    backImage: '',
    variants: { S: 0, M: 0, L: 0, XL: 0 },
};

function compressImageFile(file) {
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            try {
                let { width, height } = img;
                if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
                    const ratio = Math.min(
                        MAX_IMAGE_DIMENSION / width,
                        MAX_IMAGE_DIMENSION / height
                    );
                    width = Math.round(width * ratio);
                    height = Math.round(height * ratio);
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
                    return;
                }

                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(img, 0, 0, width, height);

                let dataUrl = canvas.toDataURL('image/jpeg', 0.82);
                if (dataUrl.length > MAX_DATA_URL_LENGTH) {
                    dataUrl = canvas.toDataURL('image/jpeg', 0.68);
                }
                if (dataUrl.length > MAX_DATA_URL_LENGTH) {
                    reject(new Error('Ukuran hasil kompresi foto masih terlalu besar. Pilih foto yang lebih kecil.'));
                    return;
                }

                resolve(dataUrl);
            } catch {
                reject(new Error('Gagal memproses file gambar.'));
            } finally {
                URL.revokeObjectURL(objectUrl);
            }
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('File bukan gambar yang valid.'));
        };

        img.src = objectUrl;
    });
}

export default function ModalProduk({ isOpen, initialProduct, onClose, onSave }) {
    const [form, setForm] = useState(EMPTY_FORM);
    const [showAiPicker, setShowAiPicker] = useState(false);
    const [aiMockups, setAiMockups] = useState([]);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const frontInputRef = useRef(null);
    const backInputRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;

        setError('');
        setSaving(false);

        try {
            const saved = localStorage.getItem(MOCKUP_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                setAiMockups(Array.isArray(parsed) ? parsed : []);
            } else {
                setAiMockups([]);
            }
        } catch {
            setAiMockups([]);
        }

        if (initialProduct) {
            setForm({
                name: initialProduct.name || '',
                sku: initialProduct.sku || '',
                category: initialProduct.category || 'Workshirt',
                price: initialProduct.price ?? '',
                publishStatus: initialProduct.publishStatus || 'Aktif',
                batchName: initialProduct.batchName || 'Batch 1',
                color: initialProduct.color || '',
                description: initialProduct.description || '',
                frontImage: initialProduct.image || initialProduct.images?.[0] || '',
                backImage: initialProduct.backImage || initialProduct.images?.[1] || '',
                variants: {
                    S: initialProduct.variants?.S ?? 0,
                    M: initialProduct.variants?.M ?? 0,
                    L: initialProduct.variants?.L ?? 0,
                    XL: initialProduct.variants?.XL ?? 0,
                },
            });
        } else {
            setForm(EMPTY_FORM);
        }
        setShowAiPicker(false);
    }, [initialProduct, isOpen]);

    const isEdit = Boolean(initialProduct);
    const totalStok = ['S', 'M', 'L', 'XL'].reduce(
        (sum, size) => sum + (Number(form.variants[size]) || 0),
        0
    );

    const handleVariantChange = (size, value) => {
        const qty = Math.max(0, Number(value) || 0);
        setForm((prev) => ({
            ...prev,
            variants: { ...prev.variants, [size]: qty },
        }));
    };

    const handleFileUpload = async (side, e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        setError('');
        if (!file.type.startsWith('image/')) {
            setError('Format file harus berupa gambar (JPG, PNG, atau WebP).');
            return;
        }
        if (file.size > MAX_RAW_FILE_BYTES) {
            setError('Ukuran foto maksimal 5MB.');
            return;
        }

        try {
            const compressedDataUrl = await compressImageFile(file);
            setForm((prev) => ({
                ...prev,
                [side === 'front' ? 'frontImage' : 'backImage']: compressedDataUrl,
            }));
        } catch (err) {
            setError(err?.message || 'Gagal membaca file foto.');
        }
    };

    const handleSmartUploadClick = () => {
        if (!form.frontImage) {
            frontInputRef.current?.click();
        } else if (!form.backImage) {
            backInputRef.current?.click();
        } else {
            frontInputRef.current?.click();
        }
    };

    const handleApplyMockup = (mockup) => {
        setError('');
        setForm((prev) => ({
            ...prev,
            frontImage: mockup.front,
            backImage: mockup.back || '',
        }));
        setShowAiPicker(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        setError('');

        if (!form.name.trim()) {
            setError('Nama produk wajib diisi.');
            return;
        }

        if (!form.color.trim() || form.color.trim().toLowerCase() === 'unknown') {
            setError('Warna produk wajib diisi (contoh: Hitam, Putih, Navy).');
            return;
        }

        const numericPrice = Number(form.price);
        if (Number.isNaN(numericPrice) || numericPrice < 1000) {
            setError('Harga satuan minimal Rp 1.000.');
            return;
        }

        const slug = form.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

        const fallbackImg =
            'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80';
        const finalFront = form.frontImage || fallbackImg;
        const finalBack = form.backImage || '';

        setSaving(true);
        try {
            const saved = await onSave({
                ...(initialProduct || {}),
                id: isEdit ? initialProduct.id : `${slug}-${Date.now()}`,
                name: form.name.trim(),
                sku:
                    form.sku?.trim() ||
                    `TNS-${Math.floor(100 + Math.random() * 900)}`,
                category: form.category,
                price: Math.round(numericPrice),
                publishStatus: form.publishStatus,
                batchName: form.batchName.trim() || 'Batch 1',
                color: form.color.trim(),
                description: form.description.trim(),
                image: finalFront,
                backImage: finalBack,
                images: finalBack ? [finalFront, finalBack] : [finalFront],
                variants: {
                    S: Number(form.variants.S) || 0,
                    M: Number(form.variants.M) || 0,
                    L: Number(form.variants.L) || 0,
                    XL: Number(form.variants.XL) || 0,
                },
            });

            if (saved) onClose();
        } catch (err) {
            setError(err?.message || 'Gagal menyimpan produk. Coba lagi.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <DraggableModal isOpen={isOpen} onClose={onClose} maxWidth="max-w-[796px]">
            <div
                style={{ touchAction: 'none' }}
                className="flex items-start justify-between gap-4 mb-5 cursor-grab active:cursor-grabbing select-none"
            >
                <h2 className="font-poppins text-2xl sm:text-[32px] font-bold text-black leading-tight">
                    {isEdit ? 'Edit Produk' : 'Tambah Produk Baru'}
                </h2>
                <button
                    type="button"
                    disabled={saving}
                    onClick={onClose}
                    className="p-1.5 text-[#8C8E8D] hover:text-black transition-colors cursor-pointer disabled:opacity-40"
                    aria-label="Tutup modal"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="bg-[#E1E1D9] rounded-[15px] px-5 py-5">
                    <div className="flex flex-col md:flex-row md:items-center gap-5">
                        <div className="flex items-start gap-5 shrink-0">
                            <div className="flex flex-col items-start">
                                <div className="relative w-[124px] h-[124px] rounded-[14px] bg-white p-2.5 overflow-hidden">
                                    <input
                                        ref={frontInputRef}
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(e) => handleFileUpload('front', e)}
                                        className="hidden"
                                    />
                                    {form.frontImage ? (
                                        <>
                                            <img
                                                src={form.frontImage}
                                                alt="Tampak Depan"
                                                onClick={() => frontInputRef.current?.click()}
                                                className="w-full h-full object-contain cursor-pointer"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setForm((p) => ({ ...p, frontImage: '' }))}
                                                className="absolute top-2 right-2 text-[#8C8E8D] hover:text-black cursor-pointer"
                                                title="Hapus foto depan"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => frontInputRef.current?.click()}
                                            className="w-full h-full rounded-[10px] border border-dashed border-[#8C8E8D]/50 flex flex-col items-center justify-center gap-1 text-[#8C8E8D] hover:text-[#121934] hover:border-[#121934] transition-colors cursor-pointer"
                                            aria-label="Unggah foto depan"
                                        >
                                            <Plus className="w-5 h-5" />
                                            <span className="font-poppins text-[10px]">Unggah</span>
                                        </button>
                                    )}
                                </div>
                                <span className="font-poppins italic font-light text-[9px] text-[#8C8E8D] mt-1 pl-1">
                                    *Depan
                                </span>
                            </div>

                            <div className="flex flex-col items-start">
                                <div className="relative w-[124px] h-[124px] rounded-[14px] bg-white p-2.5 overflow-hidden">
                                    <input
                                        ref={backInputRef}
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(e) => handleFileUpload('back', e)}
                                        className="hidden"
                                    />
                                    {form.backImage ? (
                                        <>
                                            <img
                                                src={form.backImage}
                                                alt="Tampak Belakang"
                                                onClick={() => backInputRef.current?.click()}
                                                className="w-full h-full object-contain cursor-pointer"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setForm((p) => ({ ...p, backImage: '' }))}
                                                className="absolute top-2 right-2 text-[#8C8E8D] hover:text-black cursor-pointer"
                                                title="Hapus foto belakang"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => backInputRef.current?.click()}
                                            className="w-full h-full rounded-[10px] border border-dashed border-[#8C8E8D]/50 flex flex-col items-center justify-center gap-1 text-[#8C8E8D] hover:text-[#121934] hover:border-[#121934] transition-colors cursor-pointer"
                                            aria-label="Unggah foto belakang"
                                        >
                                            <Plus className="w-5 h-5" />
                                            <span className="font-poppins text-[10px]">Unggah</span>
                                        </button>
                                    )}
                                </div>
                                <span className="font-poppins italic font-light text-[9px] text-[#8C8E8D] mt-1 pl-1">
                                    *Belakang
                                </span>
                            </div>
                        </div>

                        <div className="flex-1 min-w-0">
                            <h3 className="text-lg sm:text-[22px] font-extrabold text-[#090F15] leading-snug">
                                Foto Produk Katalog (Depan &amp; Belakang)
                            </h3>
                            <p className="text-sm sm:text-[16px] font-light text-[#090F15] mt-1">
                                Format JPG/PNG/WebP, maks. 5MB (otomatis dikompres)
                            </p>

                            <div className="flex flex-wrap items-center gap-2.5 mt-3">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={handleSmartUploadClick}
                                    className="font-poppins px-3.5 py-1 rounded-full bg-white border border-[#121934] text-[#121934] text-[13px] font-medium hover:bg-[#121934]/5 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                    Unggah Foto
                                </button>
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => setShowAiPicker((v) => !v)}
                                    className="font-poppins px-3.5 py-1 rounded-full bg-[#121934] text-white text-[13px] font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                                >
                                    <Sparkles className="w-3.5 h-3.5" />
                                    <span>Ambil dari AI Mockup</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {showAiPicker && (
                        <div className="mt-4 pt-3 border-t border-[#121934]/15">
                            {aiMockups.length > 0 ? (
                                <>
                                    <p className="font-poppins text-xs font-medium text-[#121934] mb-2">
                                        Pilih pasangan foto dari riwayat AI Mockup:
                                    </p>
                                    <div className="flex flex-wrap gap-2.5">
                                        {aiMockups.map((item, idx) => (
                                            <button
                                                key={item.id || idx}
                                                type="button"
                                                onClick={() => handleApplyMockup(item)}
                                                className="flex items-center gap-2 bg-white rounded-[12px] p-1.5 pr-3 border border-[#121934]/20 hover:border-[#121934] transition-colors cursor-pointer"
                                            >
                                                <img
                                                    src={item.front}
                                                    alt={item.label}
                                                    className="w-9 h-9 rounded-[8px] object-cover"
                                                />
                                                {item.back && (
                                                    <img
                                                        src={item.back}
                                                        alt={`${item.label} belakang`}
                                                        className="w-9 h-9 rounded-[8px] object-cover"
                                                    />
                                                )}
                                                <span className="font-poppins text-xs font-medium text-[#090F15]">
                                                    {item.label}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <p className="font-poppins text-xs text-[#555]">
                                    Belum ada riwayat dari AI Mockup Generator. Buat mockup terlebih dahulu di menu <strong>AI Mockup</strong> atau unggah foto langsung.
                                </p>
                            )}
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="font-poppins block text-[16px] font-medium text-black mb-1.5">
                            Nama Produk
                        </label>
                        <input
                            type="text"
                            required
                            disabled={saving}
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            className="w-full h-[38px] rounded-full border border-[#141937] px-4 text-[15px] font-light text-[#090F15] focus:outline-none focus:ring-1 focus:ring-[#141937] disabled:opacity-60"
                        />
                    </div>

                    <div>
                        <label className="font-poppins block text-[16px] font-medium text-black mb-1.5">
                            Kategori
                        </label>
                        <div className="relative">
                            <select
                                disabled={saving}
                                value={form.category}
                                onChange={(e) => setForm({ ...form, category: e.target.value })}
                                className="w-full h-[38px] rounded-full border border-[#141937] pl-4 pr-10 text-[15px] font-light text-[#090F15] bg-white appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#141937] disabled:opacity-60"
                            >
                                <option value="Workshirt">Workshirt</option>
                                <option value="Longsleeve">Longsleeve</option>
                                <option value="T-Shirt">T-Shirt</option>
                                <option value="Polo">Polo</option>
                            </select>
                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#141937] text-white flex items-center justify-center">
                                <ChevronDown className="w-4 h-4" />
                            </span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="font-poppins block text-[16px] font-medium text-black">
                        Warna*
                        <input
                            type="text"
                            required
                            disabled={saving}
                            placeholder="Contoh: Hitam, Putih, Navy"
                            value={form.color}
                            onChange={(e) => setForm({ ...form, color: e.target.value })}
                            className="mt-1.5 w-full h-[38px] rounded-full border border-[#141937] px-4 text-[15px] font-light disabled:opacity-60"
                        />
                    </label>
                    <label className="font-poppins block text-[16px] font-medium text-black">
                        Batch
                        <input
                            type="text"
                            disabled={saving}
                            value={form.batchName}
                            onChange={(e) => setForm({ ...form, batchName: e.target.value })}
                            className="mt-1.5 w-full h-[38px] rounded-full border border-[#141937] px-4 text-[15px] font-light disabled:opacity-60"
                        />
                    </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="font-poppins block text-[16px] font-medium text-black mb-1.5">
                            Harga Satuan
                        </label>
                        <input
                            type="number"
                            min="1000"
                            step="1000"
                            required
                            disabled={saving}
                            value={form.price}
                            onChange={(e) => setForm({ ...form, price: e.target.value })}
                            className="w-full h-[38px] rounded-full border border-[#141937] px-4 text-[15px] font-light text-[#090F15] focus:outline-none focus:ring-1 focus:ring-[#141937] disabled:opacity-60"
                        />
                    </div>

                    <div>
                        <label className="font-poppins block text-[16px] font-medium text-black mb-1.5">
                            Status Tayang:
                        </label>
                        <div className="h-[40px] rounded-full border border-[#141937] p-1 grid grid-cols-2 items-center">
                            {['Aktif', 'Arsip'].map((status) => {
                                const active = form.publishStatus === status;
                                return (
                                    <button
                                        key={status}
                                        type="button"
                                        disabled={saving}
                                        onClick={() => setForm({ ...form, publishStatus: status })}
                                        className={`font-poppins h-full rounded-full text-[15px] font-medium transition-colors cursor-pointer disabled:opacity-60 ${active
                                            ? 'bg-[#141937] text-white'
                                            : 'text-[#141937] hover:bg-[#141937]/5'
                                            }`}
                                    >
                                        {status}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div>
                    <label className="font-poppins block text-[16px] font-medium text-black mb-2">
                        Stok Per Ukuran
                    </label>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                        {['S', 'M', 'L', 'XL'].map((size) => (
                            <div key={size} className="flex items-center gap-2.5">
                                <span className="text-[16px] text-black w-5">{size}</span>
                                <input
                                    type="number"
                                    min="0"
                                    disabled={saving}
                                    value={form.variants[size]}
                                    onChange={(e) => handleVariantChange(size, e.target.value)}
                                    className="w-[95px] h-[34px] rounded-full border border-[#141937] px-3 text-center text-[15px] font-light text-[#090F15] focus:outline-none focus:ring-1 focus:ring-[#141937] disabled:opacity-60"
                                />
                            </div>
                        ))}
                    </div>
                </div>

                <div>
                    <label className="font-poppins block text-[16px] font-medium text-black mb-1.5">
                        Deskripsi Produk
                    </label>
                    <textarea
                        rows={3}
                        disabled={saving}
                        placeholder="Tulis deskripsi produk, detail bahan, potongan, dll. (tekan Enter untuk baris baru)"
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        className="w-full rounded-[18px] border border-[#141937] px-4 py-2.5 text-[15px] font-light text-[#090F15] leading-relaxed resize-y focus:outline-none focus:ring-1 focus:ring-[#141937] disabled:opacity-60"
                    />
                </div>

                {error && (
                    <div className="flex items-center gap-2 rounded-[12px] bg-red-50 px-4 py-2.5 text-xs sm:text-sm text-red-700">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                    <div className="flex items-start gap-2 text-black max-w-[380px]">
                        <Info className="w-4 h-4 mt-0.5 shrink-0" />
                        <p className="font-poppins text-[14px] font-light leading-snug">
                            Total stok: <strong className="font-medium">{totalStok} pcs</strong> • Stok otomatis berkurang saat pembayaran dikonfirmasi lunas.
                        </p>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 shrink-0">
                        <button
                            type="button"
                            disabled={saving}
                            onClick={onClose}
                            className="font-poppins px-5 py-2 rounded-full border border-[#121934] text-[#121934] text-[16px] font-medium hover:bg-[#121934]/5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="font-poppins px-6 py-2 rounded-full bg-[#121934] text-white text-[16px] font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {saving
                                ? 'Menyimpan...'
                                : isEdit
                                    ? 'Simpan Perubahan'
                                    : 'Simpan Produk'}
                        </button>
                    </div>
                </div>
            </form>
        </DraggableModal>
    );
}