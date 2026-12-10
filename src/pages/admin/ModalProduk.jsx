import { useEffect, useRef, useState } from 'react';
import { X, ChevronDown, Info, Sparkles } from 'lucide-react';

const EMPTY_FORM = {
    name: '',
    sku: '',
    category: 'Workshirt',
    price: '',
    publishStatus: 'Aktif',
    description: '',
    frontImage: '',
    backImage: '',
    variants: { S: 0, M: 0, L: 0, XL: 0 },
};

const SAMPLE_AI_MOCKUPS = [
    {
        label: 'TNS Essence #White',
        front: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80',
        back: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=600&q=80',
    },
    {
        label: 'TNS Legacy #Navy',
        front: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80',
        back: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=600&q=80',
    },
];

export default function ModalProduk({ isOpen, initialProduct, onClose, onSave }) {
    const [form, setForm] = useState(EMPTY_FORM);
    const [showAiPicker, setShowAiPicker] = useState(false);

    const frontInputRef = useRef(null);
    const backInputRef = useRef(null);

    useEffect(() => {
        if (initialProduct) {
            setForm({
                name: initialProduct.name || '',
                sku: initialProduct.sku || '',
                category: initialProduct.category || 'Workshirt',
                price: initialProduct.price ?? '',
                publishStatus: initialProduct.publishStatus || 'Aktif',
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

    if (!isOpen) return null;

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

    const handleFileUpload = (side, e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            alert('Ukuran foto maksimal 5MB.');
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            setForm((prev) => ({
                ...prev,
                [side === 'front' ? 'frontImage' : 'backImage']: reader.result,
            }));
        };
        reader.readAsDataURL(file);
        e.target.value = '';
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
        setForm((prev) => ({
            ...prev,
            frontImage: mockup.front,
            backImage: mockup.back,
        }));
        setShowAiPicker(false);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.name.trim()) return;

        const slug = form.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

        const fallbackImg =
            'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80';
        const finalFront = form.frontImage || fallbackImg;
        const finalBack = form.backImage || '';

        onSave({
            ...(initialProduct || {}),
            id: isEdit ? initialProduct.id : `${slug}-${Date.now()}`,
            name: form.name.trim(),
            sku:
                form.sku?.trim() ||
                `TNS-${Math.floor(100 + Math.random() * 900)}`,
            category: form.category,
            price: Math.max(0, Number(form.price) || 0),
            publishStatus: form.publishStatus,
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

        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
            <div className="relative w-full max-w-[796px] bg-white rounded-[20px] shadow-[0_10px_50px_rgba(0,0,0,0.25)] p-6 sm:p-[30px] my-auto">
                {/* Header & Tombol Close */}
                <div className="flex items-start justify-between gap-4 mb-5">
                    <h2 className="font-poppins text-2xl sm:text-[32px] font-bold text-black leading-tight">
                        {isEdit ? 'Edit Produk' : 'Tambah Produk Baru'}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-[#8C8E8D] hover:text-black transition-colors cursor-pointer"
                        aria-label="Tutup modal"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Kotak Upload 2 Foto (Depan & Belakang) #E1E1D9 */}
                    <div className="bg-[#E1E1D9] rounded-[15px] px-5 sm:px-[28px] py-5">
                        <div className="flex flex-col md:flex-row md:items-center gap-5">
                            {/* 2 Slot Thumbnail Putih + Label *Depan & *Belakang */}
                            <div className="flex items-start gap-3.5 shrink-0">
                                {/* Slot 1: *Depan */}
                                <div className="flex flex-col items-start">
                                    <div className="relative w-[96px] h-[96px] rounded-[14px] bg-white overflow-hidden">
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
                                                    className="w-full h-full object-cover cursor-pointer"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setForm((p) => ({ ...p, frontImage: '' }))}
                                                    className="absolute top-1.5 right-1.5 text-[#8C8E8D] hover:text-black cursor-pointer"
                                                    title="Hapus foto depan"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => frontInputRef.current?.click()}
                                                className="w-full h-full cursor-pointer"
                                                aria-label="Unggah foto depan"
                                            />
                                        )}
                                    </div>
                                    <span className="font-poppins text-[10px] text-[#8C8E8D] mt-1 pl-1">
                                        *Depan
                                    </span>
                                </div>

                                {/* Slot 2: *Belakang */}
                                <div className="flex flex-col items-start">
                                    <div className="relative w-[96px] h-[96px] rounded-[14px] bg-white overflow-hidden">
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
                                                    className="w-full h-full object-cover cursor-pointer"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setForm((p) => ({ ...p, backImage: '' }))}
                                                    className="absolute top-1.5 right-1.5 text-[#8C8E8D] hover:text-black cursor-pointer"
                                                    title="Hapus foto belakang"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => backInputRef.current?.click()}
                                                className="w-full h-full cursor-pointer"
                                                aria-label="Unggah foto belakang"
                                            />
                                        )}
                                    </div>
                                    <span className="font-poppins text-[10px] text-[#8C8E8D] mt-1 pl-1">
                                        *Belakang
                                    </span>
                                </div>
                            </div>

                            {/* Keterangan & 2 Tombol Aksi Foto */}
                            <div className="flex-1 min-w-0">
                                <h3 className="text-lg sm:text-[21px] font-extrabold text-[#090F15] leading-snug">
                                    Foto Produk Katalog (Depan &amp; Belakang)
                                </h3>
                                <p className="text-sm sm:text-[17px] font-light text-[#090F15] mt-0.5">
                                    Format JPG/PNG, maks. 5MB
                                </p>

                                <div className="flex flex-wrap items-center gap-2.5 mt-3">
                                    <button
                                        type="button"
                                        onClick={handleSmartUploadClick}
                                        className="font-poppins px-4 py-1.5 rounded-full bg-white border border-[#121934] text-[#121934] text-sm font-medium hover:bg-[#121934]/5 transition-colors cursor-pointer"
                                    >
                                        Unggah Foto
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowAiPicker((v) => !v)}
                                        className="font-poppins px-4 py-1.5 rounded-full bg-[#121934] text-white text-sm font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
                                    >
                                        <Sparkles className="w-3.5 h-3.5" />
                                        <span>Ambil dari AI Mockup</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Pemilih Cepat Riwayat AI Mockup */}
                        {showAiPicker && (
                            <div className="mt-4 pt-3 border-t border-[#121934]/15">
                                <p className="font-poppins text-xs font-medium text-[#121934] mb-2">
                                    Pilih pasangan foto (Depan &amp; Belakang) dari riwayat AI Mockup:
                                </p>
                                <div className="flex flex-wrap gap-2.5">
                                    {SAMPLE_AI_MOCKUPS.map((item) => (
                                        <button
                                            key={item.label}
                                            type="button"
                                            onClick={() => handleApplyMockup(item)}
                                            className="flex items-center gap-2 bg-white rounded-[12px] p-1.5 pr-3 border border-[#121934]/20 hover:border-[#121934] transition-colors cursor-pointer"
                                        >
                                            <img
                                                src={item.front}
                                                alt={item.label}
                                                className="w-9 h-9 rounded-[8px] object-cover"
                                            />
                                            <img
                                                src={item.back}
                                                alt={`${item.label} belakang`}
                                                className="w-9 h-9 rounded-[8px] object-cover"
                                            />
                                            <span className="font-poppins text-xs font-medium text-[#090F15]">
                                                {item.label}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Baris 1: Nama Produk & Kategori */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="font-poppins block text-[15px] font-medium text-black mb-1.5">
                                Nama Produk
                            </label>
                            <input
                                type="text"
                                required
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                className="font-poppins w-full h-[40px] rounded-full border border-[#141937] px-4 text-sm text-black focus:outline-none focus:ring-1 focus:ring-[#141937]"
                            />
                        </div>

                        <div>
                            <label className="font-poppins block text-[15px] font-medium text-black mb-1.5">
                                Kategori
                            </label>
                            <div className="relative">
                                <select
                                    value={form.category}
                                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                                    className="font-poppins w-full h-[40px] rounded-full border border-[#141937] pl-4 pr-10 text-sm text-black bg-white appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#141937]"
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

                    {/* Baris 2: Harga Satuan & Status Tayang */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="font-poppins block text-[15px] font-medium text-black mb-1.5">
                                Harga Satuan
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="1000"
                                required
                                value={form.price}
                                onChange={(e) => setForm({ ...form, price: e.target.value })}
                                className="font-poppins w-full h-[40px] rounded-full border border-[#141937] px-4 text-sm text-black focus:outline-none focus:ring-1 focus:ring-[#141937]"
                            />
                        </div>

                        <div>
                            <label className="font-poppins block text-[15px] font-medium text-black mb-1.5">
                                Status Tayang:
                            </label>
                            <div className="h-[40px] rounded-full border border-[#141937] p-1 grid grid-cols-2 items-center">
                                {['Aktif', 'Arsip'].map((status) => {
                                    const active = form.publishStatus === status;
                                    return (
                                        <button
                                            key={status}
                                            type="button"
                                            onClick={() => setForm({ ...form, publishStatus: status })}
                                            className={`font-poppins h-full rounded-full text-sm font-medium transition-colors cursor-pointer ${active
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

                    {/* Baris 3: Stok Per Ukuran (S, M, L, XL sejajar) */}
                    <div>
                        <label className="font-poppins block text-[15px] font-medium text-black mb-2">
                            Stok Per Ukuran
                        </label>
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
                            {['S', 'M', 'L', 'XL'].map((size) => (
                                <div key={size} className="flex items-center gap-2.5">
                                    <span className="text-[15px] font-medium text-black w-5">
                                        {size}
                                    </span>
                                    <input
                                        type="number"
                                        min="0"
                                        value={form.variants[size]}
                                        onChange={(e) => handleVariantChange(size, e.target.value)}
                                        className="font-poppins w-[95px] h-[30px] rounded-full border border-[#141937] px-3 text-center text-sm text-black focus:outline-none focus:ring-1 focus:ring-[#141937]"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Baris 4: Deskripsi Singkat */}
                    <div>
                        <label className="font-poppins block text-[15px] font-medium text-black mb-1.5">
                            Deskripsi Singkat
                        </label>
                        <input
                            type="text"
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            className="font-poppins w-full h-[40px] rounded-full border border-[#141937] px-4 text-sm text-black focus:outline-none focus:ring-1 focus:ring-[#141937]"
                        />
                    </div>

                    {/* Footer: Info Total Stok + Tombol Batal & Simpan Produk */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                        <div className="flex items-start gap-2 text-black max-w-[360px]">
                            <Info className="w-4 h-4 mt-0.5 shrink-0" />
                            <p className="font-poppins text-[13px] font-light leading-snug">
                                Total stok: <strong className="font-medium">{totalStok} pcs</strong> • Stok otomatis berkurang saat pesanan masuk.
                            </p>
                        </div>

                        <div className="flex items-center justify-end gap-2.5 shrink-0">
                            <button
                                type="button"
                                onClick={onClose}
                                className="font-poppins px-5 py-2 rounded-full border border-[#121934] text-[#121934] text-sm font-medium hover:bg-[#121934]/5 transition-colors cursor-pointer"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                className="font-poppins px-6 py-2 rounded-full bg-[#121934] text-white text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
                            >
                                Simpan Produk
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}