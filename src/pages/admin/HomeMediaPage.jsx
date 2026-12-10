import { useEffect, useRef, useState } from 'react';
import {
    Upload,
    RotateCcw,
    Plus,
    Trash2,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    ExternalLink,
    Images,
    Sparkles,
    Clock,
} from 'lucide-react';
import {
    DEFAULT_HOME_MEDIA,
    compressImageFile,
    loadHomeMedia,
    resetHomeMedia,
    saveHomeMedia,
} from '../../utils/homeMediaStorage';

const INTERVAL_OPTIONS = [
    { label: '3 detik', value: 3000 },
    { label: '4 detik', value: 4000 },
    { label: '4,5 detik', value: 4500 },
    { label: '5 detik', value: 5000 },
    { label: '6 detik', value: 6000 },
    { label: '8 detik', value: 8000 },
];

const TEXTURE_SLOTS = [
    {
        key: 'bestSellerBg',
        title: 'Background Seksi Best Seller',
        desc: 'Tekstur foto halus di belakang kartu Best Seller (warna Navy).',
        previewType: 'navy',
    },
    {
        key: 'newArrivalsBg',
        title: 'Background Seksi New Arrivals',
        desc: 'Tekstur foto halus di belakang kartu New Arrivals (warna Cokelat).',
        previewType: 'brown',
    },
];

export default function HomeMediaPage() {
    const [media, setMedia] = useState(() => loadHomeMedia());
    const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
    const [isDirty, setIsDirty] = useState(false);

    // Live preview state untuk Hero (Fade) & Banner Tengah (Slide)
    const [heroPreviewIdx, setHeroPreviewIdx] = useState(0);
    const [quotePreviewSlide, setQuotePreviewSlide] = useState(0);
    const [quotePreviewAnim, setQuotePreviewAnim] = useState(true);

    const addHeroInputRef = useRef(null);
    const addQuoteInputRef = useRef(null);
    const addLookbookInputRef = useRef(null);

    // Live preview Hero (Crossfade)
    useEffect(() => {
        setHeroPreviewIdx(0);
        if (media.heroImages.length <= 1) return;
        const timer = setInterval(() => {
            setHeroPreviewIdx((prev) => (prev + 1) % media.heroImages.length);
        }, media.heroInterval || 4500);
        return () => clearInterval(timer);
    }, [media.heroImages.length, media.heroInterval]);

    // Live preview Banner Tengah (Slide ke samping)
    useEffect(() => {
        setQuotePreviewAnim(false);
        setQuotePreviewSlide(0);
        if (media.quoteImages.length <= 1) return;
        const timer = setInterval(() => {
            setQuotePreviewAnim(true);
            setQuotePreviewSlide((prev) => (prev >= media.quoteImages.length ? 1 : prev + 1));
        }, media.quoteInterval || 4000);
        return () => clearInterval(timer);
    }, [media.quoteImages.length, media.quoteInterval]);

    useEffect(() => {
        if (media.quoteImages.length > 1 && quotePreviewSlide === media.quoteImages.length) {
            const snap = setTimeout(() => {
                setQuotePreviewAnim(false);
                setQuotePreviewSlide(0);
            }, 750);
            return () => clearTimeout(snap);
        }
    }, [quotePreviewSlide, media.quoteImages.length]);

    const showNotice = (type, text) => {
        setStatusMsg({ type, text });
        setTimeout(() => {
            setStatusMsg((prev) => (prev.text === text ? { type: '', text: '' } : prev));
        }, 3500);
    };

    // Helper generik untuk daftar foto (heroImages, quoteImages, lookbookImages)
    const handleAddToList = async (listKey, maxWidth, e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (!files.length) return;

        try {
            const compressed = await Promise.all(
                files.map((file) => compressImageFile(file, { maxWidth, quality: 0.76 }))
            );
            setMedia((prev) => ({
                ...prev,
                [listKey]: [...prev[listKey], ...compressed],
            }));
            setIsDirty(true);
        } catch {
            showNotice('error', 'Sebagian foto gagal diproses. Pastikan format JPG/PNG/WebP.');
        }
    };

    const handleReplaceInList = async (listKey, index, maxWidth, e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        try {
            const dataUrl = await compressImageFile(file, { maxWidth, quality: 0.76 });
            setMedia((prev) => ({
                ...prev,
                [listKey]: prev[listKey].map((img, i) => (i === index ? dataUrl : img)),
            }));
            setIsDirty(true);
        } catch {
            showNotice('error', 'Gagal mengganti foto.');
        }
    };

    const handleMoveInList = (listKey, index, direction) => {
        const target = index + direction;
        setMedia((prev) => {
            const arr = prev[listKey];
            if (target < 0 || target >= arr.length) return prev;
            const updated = [...arr];
            [updated[index], updated[target]] = [updated[target], updated[index]];
            return { ...prev, [listKey]: updated };
        });
        setIsDirty(true);
    };

    const handleRemoveFromList = (listKey, index, label) => {
        if (media[listKey].length <= 1) {
            showNotice('error', `Minimal harus ada 1 foto di ${label}.`);
            return;
        }
        setMedia((prev) => ({
            ...prev,
            [listKey]: prev[listKey].filter((_, i) => i !== index),
        }));
        setIsDirty(true);
    };

    // Upload 1 foto untuk tekstur Best Seller / New Arrivals
    const handleUploadBg = async (slotKey, e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        try {
            const dataUrl = await compressImageFile(file, { maxWidth: 1280, quality: 0.76 });
            setMedia((prev) => ({ ...prev, [slotKey]: dataUrl }));
            setIsDirty(true);
        } catch {
            showNotice('error', 'Gagal memproses gambar. Pastikan file berupa JPG/PNG/WebP.');
        }
    };

    const handleResetSingleBg = (slotKey) => {
        setMedia((prev) => ({ ...prev, [slotKey]: DEFAULT_HOME_MEDIA[slotKey] }));
        setIsDirty(true);
    };

    const handleSaveAll = () => {
        try {
            saveHomeMedia(media);
            setIsDirty(false);
            showNotice('success', 'Semua foto & transisi Beranda berhasil disimpan dan aktif di toko!');
        } catch {
            showNotice(
                'error',
                'Memori browser penuh! Coba kurangi beberapa foto agar ukuran penyimpanan cukup.'
            );
        }
    };

    const handleResetAll = () => {
        const confirmed = window.confirm(
            'Kembalikan semua foto background, banner slideshow, dan galeri berjalan ke default awal?'
        );
        if (!confirmed) return;
        const defaults = resetHomeMedia();
        setMedia(defaults);
        setIsDirty(false);
        showNotice('success', 'Semua foto Beranda dikembalikan ke tampilan default.');
    };

    const previewLookbookTrack = [];
    while (previewLookbookTrack.length < Math.max(6, media.lookbookImages.length)) {
        previewLookbookTrack.push(...media.lookbookImages);
    }

    const quotePreviewTrack =
        media.quoteImages.length > 1
            ? [...media.quoteImages, media.quoteImages[0]]
            : media.quoteImages;

    return (
        <div className="space-y-6">
            {/* Header Halaman */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="font-poppins">
                    <h1 className="text-3xl sm:text-[34px] font-medium text-black leading-tight">
                        Tampilan Beranda
                    </h1>
                    <p className="text-sm text-black font-light mt-1">
                        Atur slideshow Banner Utama (fade), Banner Tengah (slide), latar produk, dan galeri lookbook berjalan.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <a
                        href="/"
                        target="_blank"
                        rel="noreferrer"
                        className="font-poppins h-[39px] px-4 rounded-full bg-white border border-[#141937]/25 text-[#141937] text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-[#141937]/5 transition-colors"
                    >
                        <span>Lihat Beranda</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                        type="button"
                        onClick={handleResetAll}
                        className="font-poppins h-[39px] px-4 rounded-full bg-white border border-[#8C8E8D] text-[#090F15] text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-black/5 transition-colors cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Default</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleSaveAll}
                        className="font-poppins h-[39px] px-5 rounded-full bg-[#141937] text-white text-[13px] font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
                    >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isDirty ? 'Simpan Perubahan*' : 'Simpan Perubahan'}</span>
                    </button>
                </div>
            </div>

            {/* Notifikasi Sukses / Error */}
            {statusMsg.text && (
                <div
                    className={`font-poppins rounded-[14px] px-4 py-3 text-sm font-medium flex items-center gap-2 ${statusMsg.type === 'error'
                            ? 'bg-[#AE292C] text-white'
                            : 'bg-[#578A56] text-white'
                        }`}
                >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{statusMsg.text}</span>
                </div>
            )}

            {/* ========================================================= */}
            {/* SEKSI 1: HERO BANNER UTAMA (CROSSFADE HALUS) */}
            {/* ========================================================= */}
            <section className="bg-white rounded-[20px] p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E1E1D9] pb-3.5">
                    <div className="font-poppins">
                        <h2 className="text-lg font-semibold text-[#090F15]">
                            Hero Banner Utama — Transisi Fade Halus ({media.heroImages.length} Foto)
                        </h2>
                        <p className="text-xs text-[#8C8E8D] mt-0.5">
                            Foto di belakang tulisan &ldquo;TRUST &amp; SONS&rdquo; akan berganti pelan dengan efek memudar (crossfade).
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <label className="font-poppins h-[36px] px-3 rounded-full border border-[#D3D1CE] text-xs text-[#090F15] inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#718495]" />
                            <select
                                value={media.heroInterval}
                                onChange={(e) => {
                                    setMedia((p) => ({ ...p, heroInterval: Number(e.target.value) }));
                                    setIsDirty(true);
                                }}
                                className="bg-transparent font-medium focus:outline-none cursor-pointer"
                            >
                                {INTERVAL_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        Ganti tiap {opt.label}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <input
                            ref={addHeroInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            multiple
                            onChange={(e) => handleAddToList('heroImages', 1360, e)}
                            className="hidden"
                        />
                        <button
                            type="button"
                            onClick={() => addHeroInputRef.current?.click()}
                            className="font-poppins h-[36px] px-4 rounded-full bg-[#141937] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Tambah Foto Hero</span>
                        </button>
                    </div>
                </div>

                {/* Live Preview Crossfade Hero */}
                <div className="relative h-[190px] sm:h-[220px] w-full rounded-[15px] overflow-hidden bg-neutral-900">
                    {media.heroImages.map((src, idx) => (
                        <img
                            key={`hero-prev-${idx}`}
                            src={src}
                            alt={`Preview Hero ${idx + 1}`}
                            className={`absolute inset-0 w-full h-full object-cover grayscale brightness-75 transition-opacity duration-1000 ease-in-out ${idx === heroPreviewIdx ? 'opacity-100' : 'opacity-0'
                                }`}
                        />
                    ))}
                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
                        <span className="font-serif text-3xl sm:text-4xl font-bold tracking-[0.1em] text-white drop-shadow">
                            TRUST &amp; SONS
                        </span>
                        <span className="mt-2 font-poppins text-[11px] px-3 py-0.5 rounded-full bg-black/45 text-white/90">
                            Live Preview Fade • Foto #{heroPreviewIdx + 1} dari {media.heroImages.length}
                        </span>
                    </div>
                </div>

                {/* Grid Daftar Foto Hero */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {media.heroImages.map((src, idx) => (
                        <div
                            key={`hero-card-${idx}`}
                            className="rounded-[14px] border border-[#E1E1D9] overflow-hidden bg-white flex flex-col"
                        >
                            <div className="relative aspect-[16/9] bg-neutral-900 overflow-hidden">
                                <img
                                    src={src}
                                    alt={`Hero ${idx + 1}`}
                                    className="w-full h-full object-cover"
                                />
                                <span className="font-poppins absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#141937]/85 text-white text-[10px] font-medium">
                                    Slide #{idx + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveFromList('heroImages', idx, 'Hero Banner Utama')}
                                    title="Hapus foto ini"
                                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 text-[#AE292C] flex items-center justify-center hover:bg-[#AE292C] hover:text-white transition-colors cursor-pointer shadow-xs"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>

                            <div className="p-2.5 flex items-center gap-2">
                                <label className="flex-1 font-poppins h-[30px] rounded-full border border-[#141937] text-[#141937] text-[11px] font-medium inline-flex items-center justify-center gap-1 hover:bg-[#141937] hover:text-white transition-colors cursor-pointer">
                                    <Upload className="w-3 h-3" />
                                    <span>Ganti</span>
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(e) => handleReplaceInList('heroImages', idx, 1360, e)}
                                        className="hidden"
                                    />
                                </label>
                                <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMoveInList('heroImages', idx, -1)}
                                    title="Geser ke kiri"
                                    className="w-8 h-[30px] rounded-full bg-[#E1E1D9]/70 text-[#141937] inline-flex items-center justify-center hover:bg-[#E1E1D9] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                                >
                                    <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="button"
                                    disabled={idx === media.heroImages.length - 1}
                                    onClick={() => handleMoveInList('heroImages', idx, 1)}
                                    title="Geser ke kanan"
                                    className="w-8 h-[30px] rounded-full bg-[#E1E1D9]/70 text-[#141937] inline-flex items-center justify-center hover:bg-[#E1E1D9] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                                >
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ========================================================= */}
            {/* SEKSI 2: BANNER TENGAH (SLIDE KE SAMPING) */}
            {/* ========================================================= */}
            <section className="bg-white rounded-[20px] p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E1E1D9] pb-3.5">
                    <div className="font-poppins">
                        <h2 className="text-lg font-semibold text-[#090F15]">
                            Banner Tengah (&ldquo;Crafted for Everyday&rdquo;) — Transisi Slide ({media.quoteImages.length} Foto)
                        </h2>
                        <p className="text-xs text-[#8C8E8D] mt-0.5">
                            Banner lebar di bawah lookbook akan otomatis bergeser ke samping tiap beberapa detik.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <label className="font-poppins h-[36px] px-3 rounded-full border border-[#D3D1CE] text-xs text-[#090F15] inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#718495]" />
                            <select
                                value={media.quoteInterval}
                                onChange={(e) => {
                                    setMedia((p) => ({ ...p, quoteInterval: Number(e.target.value) }));
                                    setIsDirty(true);
                                }}
                                className="bg-transparent font-medium focus:outline-none cursor-pointer"
                            >
                                {INTERVAL_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        Slide tiap {opt.label}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <input
                            ref={addQuoteInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            multiple
                            onChange={(e) => handleAddToList('quoteImages', 1360, e)}
                            className="hidden"
                        />
                        <button
                            type="button"
                            onClick={() => addQuoteInputRef.current?.click()}
                            className="font-poppins h-[36px] px-4 rounded-full bg-[#141937] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Tambah Foto Banner</span>
                        </button>
                    </div>
                </div>

                {/* Live Preview Slide ke Samping */}
                <div className="relative h-[160px] sm:h-[185px] w-full rounded-[15px] overflow-hidden bg-neutral-900">
                    <div
                        className={`flex h-full w-full ${quotePreviewAnim ? 'transition-transform duration-700 ease-in-out' : ''
                            }`}
                        style={{ transform: `translate3d(-${quotePreviewSlide * 100}%, 0, 0)` }}
                    >
                        {quotePreviewTrack.map((src, idx) => (
                            <div key={`qprev-${idx}`} className="w-full h-full shrink-0">
                                <img
                                    src={src}
                                    alt={`Preview Banner Tengah ${idx + 1}`}
                                    className="w-full h-full object-cover grayscale brightness-50"
                                />
                            </div>
                        ))}
                    </div>

                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
                        <span className="text-2xl sm:text-3xl font-normal text-white drop-shadow">
                            Crafted for Everyday
                        </span>
                        <span className="mt-2 font-poppins text-[11px] px-3 py-0.5 rounded-full bg-black/45 text-white/90">
                            Live Preview Slide • Foto #{(quotePreviewSlide % media.quoteImages.length) + 1} dari{' '}
                            {media.quoteImages.length}
                        </span>
                    </div>
                </div>

                {/* Grid Daftar Foto Banner Tengah */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {media.quoteImages.map((src, idx) => (
                        <div
                            key={`quote-card-${idx}`}
                            className="rounded-[14px] border border-[#E1E1D9] overflow-hidden bg-white flex flex-col"
                        >
                            <div className="relative aspect-[16/7] bg-neutral-900 overflow-hidden">
                                <img
                                    src={src}
                                    alt={`Banner Tengah ${idx + 1}`}
                                    className="w-full h-full object-cover"
                                />
                                <span className="font-poppins absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#141937]/85 text-white text-[10px] font-medium">
                                    Slide #{idx + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveFromList('quoteImages', idx, 'Banner Tengah')}
                                    title="Hapus foto ini"
                                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 text-[#AE292C] flex items-center justify-center hover:bg-[#AE292C] hover:text-white transition-colors cursor-pointer shadow-xs"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>

                            <div className="p-2.5 flex items-center gap-2">
                                <label className="flex-1 font-poppins h-[30px] rounded-full border border-[#141937] text-[#141937] text-[11px] font-medium inline-flex items-center justify-center gap-1 hover:bg-[#141937] hover:text-white transition-colors cursor-pointer">
                                    <Upload className="w-3 h-3" />
                                    <span>Ganti</span>
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(e) => handleReplaceInList('quoteImages', idx, 1360, e)}
                                        className="hidden"
                                    />
                                </label>
                                <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMoveInList('quoteImages', idx, -1)}
                                    title="Geser ke kiri"
                                    className="w-8 h-[30px] rounded-full bg-[#E1E1D9]/70 text-[#141937] inline-flex items-center justify-center hover:bg-[#E1E1D9] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                                >
                                    <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="button"
                                    disabled={idx === media.quoteImages.length - 1}
                                    onClick={() => handleMoveInList('quoteImages', idx, 1)}
                                    title="Geser ke kanan"
                                    className="w-8 h-[30px] rounded-full bg-[#E1E1D9]/70 text-[#141937] inline-flex items-center justify-center hover:bg-[#E1E1D9] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                                >
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ========================================================= */}
            {/* SEKSI 3: BACKGROUND TEKSTUR BEST SELLER & NEW ARRIVALS */}
            {/* ========================================================= */}
            <section className="bg-white rounded-[20px] p-5 sm:p-6 space-y-5">
                <div className="border-b border-[#E1E1D9] pb-3.5 font-poppins">
                    <h2 className="text-lg font-semibold text-[#090F15]">
                        Background Seksi Best Seller &amp; New Arrivals
                    </h2>
                    <p className="text-xs text-[#8C8E8D] mt-0.5">
                        Foto tekstur latar halus di belakang deretan kartu produk Beranda.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {TEXTURE_SLOTS.map((slot) => {
                        const imgSrc = media[slot.key];
                        const isDefault = imgSrc === DEFAULT_HOME_MEDIA[slot.key];

                        return (
                            <div
                                key={slot.key}
                                className="rounded-[16px] border border-[#E1E1D9] bg-[#F8F8F5] overflow-hidden flex flex-col"
                            >
                                <div
                                    className={`relative h-[150px] w-full overflow-hidden ${slot.previewType === 'navy' ? 'bg-[#161C40]' : 'bg-[#392D2D]'
                                        }`}
                                >
                                    <img
                                        src={imgSrc}
                                        alt={slot.title}
                                        className="w-full h-full object-cover opacity-25 mix-blend-luminosity"
                                    />
                                    <div className="absolute inset-0 flex items-center justify-center px-4 text-center pointer-events-none">
                                        <span className="font-poppins text-xs tracking-wider uppercase px-3 py-1 rounded-full bg-white/15 text-white border border-white/25">
                                            {slot.previewType === 'navy'
                                                ? 'Preview Latar Best Seller'
                                                : 'Preview Latar New Arrivals'}
                                        </span>
                                    </div>
                                </div>

                                <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-white">
                                    <div className="font-poppins">
                                        <h3 className="text-[14.5px] font-semibold text-[#090F15]">
                                            {slot.title}
                                        </h3>
                                        <p className="text-[12px] text-[#8C8E8D] mt-0.5">{slot.desc}</p>
                                    </div>

                                    <div className="flex items-center gap-2 pt-1">
                                        <label className="flex-1 font-poppins h-[36px] rounded-full bg-[#141937] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer">
                                            <Upload className="w-3.5 h-3.5" />
                                            <span>Upload Foto Baru</span>
                                            <input
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp"
                                                onChange={(e) => handleUploadBg(slot.key, e)}
                                                className="hidden"
                                            />
                                        </label>

                                        {!isDefault && (
                                            <button
                                                type="button"
                                                onClick={() => handleResetSingleBg(slot.key)}
                                                className="font-poppins h-[36px] px-3.5 rounded-full border border-[#8C8E8D] text-[#090F15] text-xs font-medium inline-flex items-center gap-1 hover:bg-black/5 cursor-pointer"
                                            >
                                                <RotateCcw className="w-3.5 h-3.5" />
                                                <span>Reset</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* ========================================================= */}
            {/* SEKSI 4: GALERI LOOKBOOK BERJALAN (MUTER KE KANAN) */}
            {/* ========================================================= */}
            <section className="bg-white rounded-[20px] p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E1E1D9] pb-3.5">
                    <div className="font-poppins">
                        <h2 className="text-lg font-semibold text-[#090F15] flex items-center gap-2">
                            <Images className="w-5 h-5 text-[#141937]" />
                            <span>Galeri Lookbook Berjalan ({media.lookbookImages.length} Foto)</span>
                        </h2>
                        <p className="text-xs text-[#8C8E8D] mt-0.5">
                            Deretan foto portrait di bawah &ldquo;Find Us On&rdquo; yang otomatis bergerak memutar ke arah kanan.
                        </p>
                    </div>

                    <div>
                        <input
                            ref={addLookbookInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            multiple
                            onChange={(e) => handleAddToList('lookbookImages', 680, e)}
                            className="hidden"
                        />
                        <button
                            type="button"
                            onClick={() => addLookbookInputRef.current?.click()}
                            className="font-poppins h-[38px] px-4 rounded-full bg-[#718495] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Tambah Foto Lookbook</span>
                        </button>
                    </div>
                </div>

                {/* Live Mini Preview Marquee */}
                <div className="rounded-[15px] bg-[#E1E1D9]/65 p-4 space-y-2.5 overflow-hidden">
                    <p className="font-poppins text-[11px] font-medium text-[#141937] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Preview Gerakan Otomatis ke Kanan (arahkan kursor untuk menjeda):</span>
                    </p>

                    <div className="w-full overflow-hidden rounded-[10px]">
                        <div className="animate-marquee-right">
                            <div className="flex items-center gap-3 pr-3 shrink-0">
                                {previewLookbookTrack.map((src, idx) => (
                                    <div
                                        key={`p1-${idx}`}
                                        className="w-[84px] h-[116px] rounded-[8px] bg-white overflow-hidden shrink-0 shadow-xs"
                                    >
                                        <img src={src} alt="" className="w-full h-full object-cover" />
                                    </div>
                                ))}
                            </div>
                            <div className="flex items-center gap-3 pr-3 shrink-0" aria-hidden="true">
                                {previewLookbookTrack.map((src, idx) => (
                                    <div
                                        key={`p2-${idx}`}
                                        className="w-[84px] h-[116px] rounded-[8px] bg-white overflow-hidden shrink-0 shadow-xs"
                                    >
                                        <img src={src} alt="" className="w-full h-full object-cover" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Daftar Kartu Edit Foto Lookbook */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {media.lookbookImages.map((src, idx) => (
                        <div
                            key={`lb-${idx}`}
                            className="rounded-[14px] border border-[#E1E1D9] bg-[#F8F8F5] overflow-hidden flex flex-col"
                        >
                            <div className="relative aspect-[276/383] bg-[#D9D9D9] overflow-hidden">
                                <img
                                    src={src}
                                    alt={`Lookbook ${idx + 1}`}
                                    className="w-full h-full object-cover"
                                />
                                <span className="font-poppins absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#141937]/85 text-white text-[10px] font-medium">
                                    #{idx + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveFromList('lookbookImages', idx, 'Galeri Lookbook')}
                                    title="Hapus foto ini"
                                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 text-[#AE292C] flex items-center justify-center hover:bg-[#AE292C] hover:text-white transition-colors cursor-pointer shadow-xs"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>

                            <div className="p-2.5 bg-white space-y-2">
                                <label className="font-poppins w-full h-[30px] rounded-full border border-[#141937] text-[#141937] text-[11px] font-medium inline-flex items-center justify-center gap-1 hover:bg-[#141937] hover:text-white transition-colors cursor-pointer">
                                    <Upload className="w-3 h-3" />
                                    <span>Ganti Foto</span>
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(e) => handleReplaceInList('lookbookImages', idx, 680, e)}
                                        className="hidden"
                                    />
                                </label>

                                <div className="flex items-center justify-between gap-1.5">
                                    <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() => handleMoveInList('lookbookImages', idx, -1)}
                                        title="Geser ke kiri"
                                        className="flex-1 h-[26px] rounded-full bg-[#E1E1D9]/70 text-[#141937] inline-flex items-center justify-center hover:bg-[#E1E1D9] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                                    >
                                        <ArrowLeft className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={idx === media.lookbookImages.length - 1}
                                        onClick={() => handleMoveInList('lookbookImages', idx, 1)}
                                        title="Geser ke kanan"
                                        className="flex-1 h-[26px] rounded-full bg-[#E1E1D9]/70 text-[#141937] inline-flex items-center justify-center hover:bg-[#E1E1D9] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                                    >
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}

                    <button
                        type="button"
                        onClick={() => addLookbookInputRef.current?.click()}
                        className="rounded-[14px] border-2 border-dashed border-[#8C8E8D]/60 bg-[#F8F8F5] min-h-[220px] flex flex-col items-center justify-center gap-2 text-[#141937]/75 hover:text-[#141937] hover:border-[#141937] transition-colors cursor-pointer p-4"
                    >
                        <div className="w-10 h-10 rounded-full bg-white shadow-xs flex items-center justify-center">
                            <Plus className="w-5 h-5" />
                        </div>
                        <span className="font-poppins text-xs font-medium text-center">
                            Tambah Foto
                        </span>
                    </button>
                </div>
            </section>
        </div>
    );
}