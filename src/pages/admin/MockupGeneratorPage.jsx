import { useEffect, useRef, useState } from 'react';
import {
    Plus,
    X,
    ChevronDown,
    Sparkles,
    Download,
    Check,
    Loader2,
} from 'lucide-react';
import { useOrders } from '../../context/OrderContext';
import { aiApi, getErrorMessage } from '../../utils/api';

const STORAGE_KEY = 'tns_ai_mockups';
const MAX_DIMENSION = 1600;
const MIN_SHORT_SIDE = 512;
const MAX_TOTAL_UPLOAD_BYTES = 3.5 * 1024 * 1024;

function processImageToStudioPng(dataUrl) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            const size = 640;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');

            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, size, size);

            const scale = Math.min((size - 64) / img.width, (size - 64) / img.height);
            const w = img.width * scale;
            const h = img.height * scale;
            const x = (size - w) / 2;
            const y = (size - h) / 2;

            ctx.filter = 'contrast(1.06) brightness(1.04) saturate(1.04)';
            ctx.drawImage(img, x, y, w, h);

            try {
                resolve(canvas.toDataURL('image/png'));
            } catch {
                resolve(dataUrl);
            }
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
    });
}

function dataUrlToFile(dataUrl, filename = 'image.png') {
    const arr = dataUrl.split(',');
    const mimeMatch = arr[0]?.match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const bstr = atob(arr[1] || '');
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
}

async function resolveImageToFile(src, fallbackName = 'mockup-image.png') {
    if (!src) return null;
    if (src instanceof File) return src;

    if (typeof src === 'string' && src.startsWith('data:')) {
        return dataUrlToFile(src, fallbackName);
    }

    try {
        const targetUrl =
            typeof src === 'string' && src.startsWith('/')
                ? `${window.location.origin}${src}`
                : src;

        const response = await fetch(targetUrl);
        if (!response.ok) return null;

        const blob = await response.blob();
        const mimeType = blob.type || 'image/png';
        const ext = mimeType.split('/')[1]?.split(';')[0] || 'png';
        const cleanBase = fallbackName.replace(/\.[^.]+$/, '');

        return new File([blob], `${cleanBase}.${ext}`, { type: mimeType });
    } catch {
        return null;
    }
}

function compressImageForUpload(file, fallbackName = 'mockup.jpg') {
    return new Promise((resolve) => {
        if (!(file instanceof File)) {
            resolve(file);
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            URL.revokeObjectURL(objectUrl);

            const origW = img.naturalWidth || img.width || 512;
            const origH = img.naturalHeight || img.height || 512;
            const shortSide = Math.min(origW, origH);
            const longSide = Math.max(origW, origH);

            let scale = 1;
            if (longSide > MAX_DIMENSION) {
                scale = MAX_DIMENSION / longSide;
            }
            if (shortSide * scale < MIN_SHORT_SIDE && shortSide >= MIN_SHORT_SIDE) {
                scale = MIN_SHORT_SIDE / shortSide;
            }

            const targetW = Math.max(1, Math.round(origW * scale));
            const targetH = Math.max(1, Math.round(origH * scale));

            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;

            const ctx = canvas.getContext('2d');
            if (!ctx) {
                resolve(file);
                return;
            }

            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.drawImage(img, 0, 0, targetW, targetH);

            const tryQuality = (quality) =>
                new Promise((resBlob) => canvas.toBlob(resBlob, 'image/jpeg', quality));

            (async () => {
                let quality = 0.85;
                let blob = await tryQuality(quality);

                while (blob && blob.size > MAX_TOTAL_UPLOAD_BYTES && quality > 0.5) {
                    quality = Number((quality - 0.1).toFixed(2));
                    blob = await tryQuality(quality);
                }

                if (!blob) {
                    resolve(file);
                    return;
                }

                const cleanBase = (file.name || fallbackName).replace(/\.[^.]+$/, '');
                resolve(
                    new File([blob], `${cleanBase}.jpg`, {
                        type: 'image/jpeg',
                        lastModified: Date.now(),
                    })
                );
            })();
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(file);
        };

        img.src = objectUrl;
    });
}

function extractMockupUrls(responseData, activeView = 'front', fallbackFront = '', fallbackBack = '') {
    const payload =
        responseData?.data?.ai_result ??
        responseData?.data ??
        responseData ??
        {};

    const imagesArray = Array.isArray(payload.images)
        ? payload.images
        : Array.isArray(payload.photos)
            ? payload.photos
            : [];

    const explicitFront =
        payload.front_image_url ||
        payload.frontImageUrl ||
        payload.front_url ||
        payload.frontUrl ||
        payload.front ||
        '';

    const explicitBack =
        payload.back_image_url ||
        payload.backImageUrl ||
        payload.back_url ||
        payload.backUrl ||
        payload.back ||
        imagesArray[1] ||
        '';

    const singleUrl =
        payload.image_url ||
        payload.imageUrl ||
        payload.url ||
        imagesArray[0] ||
        '';

    const isBack = activeView === 'back';

    let frontUrl = fallbackFront;
    let backUrl = fallbackBack;

    if (explicitFront || explicitBack) {
        if (explicitFront) frontUrl = explicitFront;
        if (explicitBack) backUrl = explicitBack;
        if (!explicitFront && !isBack && singleUrl) frontUrl = singleUrl;
        if (!explicitBack && isBack && singleUrl) backUrl = singleUrl;
    } else if (singleUrl) {
        if (isBack) {
            backUrl = singleUrl;
        } else {
            frontUrl = singleUrl;
        }
    }

    return {
        frontUrl,
        backUrl,
        meta: {
            provider: payload.provider ?? null,
            model: payload.model ?? null,
            seed: payload.seed ?? null,
            cached: payload.cached ?? null,
            status: payload.status ?? null,
        },
    };
}

function formatTimer(seconds) {
    const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
    const secs = String(seconds % 60).padStart(2, '0');
    return `${mins}:${secs}`;
}

export default function MockupGeneratorPage() {
    const { products, saveProduct } = useOrders();

    const defaultHistory = products.slice(0, 3).map((p) => ({
        id: `hist-${p.id}`,
        productId: p.id,
        label: p.name,
        front: p.image,
        back: p.backImage || p.images?.[1] || p.image,
        createdAt: 'Tersimpan',
    }));

    const [history, setHistory] = useState(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch {
        }
        return defaultHistory;
    });

    const [rawFront, setRawFront] = useState(products[0]?.image || '');
    const [rawBack, setRawBack] = useState('');
    const [frontFile, setFrontFile] = useState(null);
    const [backFile, setBackFile] = useState(null);
    const [selectedProductId, setSelectedProductId] = useState(
        products[0]?.id || ''
    );
    const [customProductName, setCustomProductName] = useState('');

    // Field sesuai endpoint /v1/mockups
    const [garmentType, setGarmentType] = useState('short-sleeve work shirt');
    const [color, setColor] = useState('');
    const [view, setView] = useState('front');
    const [extraNotes, setExtraNotes] = useState('');
    const [provider, setProvider] = useState('');
    const [force, setForce] = useState(false);
    const [seed, setSeed] = useState('');

    const [isGenerating, setIsGenerating] = useState(false);
    const [elapsedSec, setElapsedSec] = useState(0);
    const [statusNote, setStatusNote] = useState('');
    const [isLocalFallback, setIsLocalFallback] = useState(false);
    const [mockupMeta, setMockupMeta] = useState(null);
    const [imageLoadError, setImageLoadError] = useState(false);
    const [previewSide, setPreviewSide] = useState('Depan');
    const [generatedMockup, setGeneratedMockup] = useState(() => ({
        front: products[0]?.image || '',
        back: products[0]?.backImage || products[0]?.images?.[1] || '',
        productName: products[0]?.name || 'TNS Essence #White',
    }));
    const [saveSuccess, setSaveSuccess] = useState(false);

    const frontInputRef = useRef(null);
    const backInputRef = useRef(null);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
        } catch {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 4)));
            } catch {
            }
        }
    }, [history]);

    useEffect(() => {
        if (!isGenerating) {
            setElapsedSec(0);
            return;
        }
        const timerId = setInterval(() => {
            setElapsedSec((prev) => prev + 1);
        }, 1000);
        return () => clearInterval(timerId);
    }, [isGenerating]);

    const selectedProduct = products.find((p) => p.id === selectedProductId);
    const effectiveProductName =
        selectedProduct?.name || customProductName.trim() || 'Produk Baru TNS';

    const handleFileChange = (side, e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 8 * 1024 * 1024) {
            alert('Ukuran foto maksimal 8MB.');
            return;
        }

        if (side === 'front') {
            setFrontFile(file);
        } else {
            setBackFile(file);
        }

        const reader = new FileReader();
        reader.onload = () => {
            if (side === 'front') {
                setRawFront(reader.result);
            } else {
                setRawBack(reader.result);
            }
            setSaveSuccess(false);
            setImageLoadError(false);
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const handleGenerate = async () => {
        if (isGenerating) return;
        if (!rawFront) {
            alert('Unggah foto tampak depan terlebih dahulu.');
            return;
        }
        if (!effectiveProductName.trim()) {
            alert('Nama produk wajib diisi.');
            return;
        }

        setIsGenerating(true);
        setSaveSuccess(false);
        setIsLocalFallback(false);
        setImageLoadError(false);
        setStatusNote('Menyiapkan & mengompres foto sebelum dikirim ke AI Mockup Service...');

        const activeView = view || (previewSide === 'Belakang' ? 'back' : 'front');
        const parsedSeed =
            seed !== '' && !Number.isNaN(Number(seed))
                ? Math.min(2147483647, Math.max(0, Math.floor(Number(seed))))
                : undefined;

        const rawFrontSource =
            frontFile || (await resolveImageToFile(rawFront, 'front-mockup.png'));
        const rawBackSource =
            backFile ||
            (rawBack ? await resolveImageToFile(rawBack, 'back-mockup.png') : null);

        if (!rawFrontSource) {
            setIsGenerating(false);
            setIsLocalFallback(true);
            setStatusNote(
                'Gagal membaca file gambar tampak depan. Silakan unggah ulang file gambar.'
            );
            return;
        }

        const resolvedFrontFile = await compressImageForUpload(
            rawFrontSource,
            'front-mockup.jpg'
        );
        const resolvedBackFile = rawBackSource
            ? await compressImageForUpload(rawBackSource, 'back-mockup.jpg')
            : null;

        const totalUploadBytes =
            (resolvedFrontFile?.size || 0) + (resolvedBackFile?.size || 0);

        if (totalUploadBytes > MAX_TOTAL_UPLOAD_BYTES) {
            setIsGenerating(false);
            setIsLocalFallback(true);
            setStatusNote(
                'Ukuran total foto masih melebihi batas aman upload (3,5 MB). Gunakan foto dengan resolusi/ukuran lebih kecil.'
            );
            return;
        }

        try {
            const formData = new FormData();
            if (activeView === 'back' && resolvedBackFile) {
                formData.append('photos', resolvedBackFile);
                formData.append('photos', resolvedFrontFile);
            } else {
                formData.append('photos', resolvedFrontFile);
                if (resolvedBackFile) {
                    formData.append('photos', resolvedBackFile);
                }
            }

            formData.append('product_name', effectiveProductName);
            if (selectedProductId) {
                formData.append('product_id', String(selectedProductId));
            }
            if (garmentType.trim()) {
                formData.append('garment_type', garmentType.trim());
            }
            if (color.trim()) {
                formData.append('color', color.trim());
            }
            if (activeView) {
                formData.append('view', activeView);
            }
            if (extraNotes.trim()) {
                formData.append('extra_notes', extraNotes.trim());
            }
            if (provider.trim()) {
                formData.append('provider', provider.trim());
            }
            formData.append('force', String(force));
            if (parsedSeed !== undefined) {
                formData.append('seed', String(parsedSeed));
            }

            const res = await aiApi.createMockup(formData);
            const resultUrls = extractMockupUrls(
                res.data,
                activeView,
                generatedMockup.front || rawFront,
                generatedMockup.back || rawBack || ''
            );

            setGeneratedMockup({
                front: resultUrls.frontUrl,
                back: resultUrls.backUrl,
                productName: effectiveProductName,
            });
            setMockupMeta(resultUrls.meta);
            setIsLocalFallback(false);
            setPreviewSide(activeView === 'back' ? 'Belakang' : 'Depan');
            setStatusNote('');
        } catch (primaryError) {
            const processedFront = await processImageToStudioPng(rawFront);
            const processedBack = rawBack
                ? await processImageToStudioPng(rawBack)
                : generatedMockup.back || '';

            setGeneratedMockup({
                front: activeView === 'back' ? (generatedMockup.front || processedFront) : processedFront,
                back: activeView === 'back' ? (processedBack || generatedMockup.back || '') : (generatedMockup.back || processedBack),
                productName: effectiveProductName,
            });
            setMockupMeta(null);
            setIsLocalFallback(true);
            setPreviewSide(activeView === 'back' ? 'Belakang' : 'Depan');
            setStatusNote(getErrorMessage(primaryError));
        } finally {
            setIsGenerating(false);
        }
    };

    const handleDownloadPng = async () => {
        const activeSrc =
            previewSide === 'Depan' ? generatedMockup.front : generatedMockup.back;
        if (!activeSrc) return;

        const safeName = (generatedMockup.productName || 'mockup-tns')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');
        const filename = `${safeName}-${previewSide.toLowerCase()}.png`;

        try {
            const response = await fetch(activeSrc);
            if (!response.ok) throw new Error('Gagal mengunduh gambar');
            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
        } catch {
            const link = document.createElement('a');
            link.href = activeSrc;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const handleSaveMockup = async () => {
        const frontToSave = generatedMockup.front || generatedMockup.back;
        const backToSave = generatedMockup.back || frontToSave;
        if (!frontToSave && !backToSave) return;

        const label =
            selectedProduct?.name || generatedMockup.productName || 'Mockup TNS';
        const newItem = {
            id: `mockup-${Date.now()}`,
            productId: selectedProduct?.id || '',
            label,
            front: frontToSave,
            back: backToSave,
            createdAt: new Date().toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
            }),
        };

        setHistory((prev) =>
            [newItem, ...prev.filter((h) => h.label !== label)].slice(0, 6)
        );

        if (selectedProduct) {
            try {
                await saveProduct(
                    {
                        ...selectedProduct,
                        image: frontToSave,
                        backImage: generatedMockup.back || selectedProduct.backImage,
                    },
                    selectedProduct.id
                );
            } catch (error) {
                alert(getErrorMessage(error));
                return;
            }
        }

        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2500);
    };

    const handleLoadFromHistory = (item) => {
        setGeneratedMockup({
            front: item.front,
            back: item.back || '',
            productName: item.label,
        });
        setRawFront(item.front);
        setRawBack(item.back && item.back !== item.front ? item.back : '');
        setFrontFile(null);
        setBackFile(null);
        if (item.productId) {
            setSelectedProductId(item.productId);
        } else {
            setSelectedProductId('');
            setCustomProductName(item.label);
        }
        setPreviewSide('Depan');
        setView('front');
        setSaveSuccess(false);
        setImageLoadError(false);
        setStatusNote('');
    };

    const activePreviewImage =
        previewSide === 'Depan' ? generatedMockup.front : generatedMockup.back;

    return (
        <div className="space-y-8 min-w-0">
            <div className="font-poppins">
                <h1 className="text-3xl sm:text-[34px] font-medium text-black leading-tight">
                    AI Mockup Generator
                </h1>
                <p className="text-sm text-black font-light mt-1">
                    Ubah foto baju mentah menjadi foto katalog profesional secara otomatis.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-7 items-stretch">
                <div className="min-w-0 bg-white rounded-[20px] p-6 sm:p-[30px] flex flex-col justify-between gap-5">
                    <h2 className="font-poppins text-xl sm:text-[25px] font-medium text-black leading-none">
                        1. Foto &amp; Pengaturan
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
                        <div className="relative h-[260px] rounded-[23px] border border-[#141937] p-4 flex flex-col items-center justify-between">
                            <input
                                ref={frontInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={(e) => handleFileChange('front', e)}
                                className="hidden"
                            />

                            {rawFront ? (
                                <>
                                    <div className="w-full flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setRawFront('');
                                                setFrontFile(null);
                                            }}
                                            className="text-[#8C8E8D] hover:text-black transition-colors cursor-pointer"
                                            title="Hapus foto tampak depan"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                    <div
                                        onClick={() => frontInputRef.current?.click()}
                                        className="w-full max-w-[176px] aspect-square rounded-[17px] overflow-hidden bg-[#F5F5F4] cursor-pointer"
                                    >
                                        <img
                                            src={rawFront}
                                            alt="Tampak Depan"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <span className="font-poppins text-[13.5px] font-medium text-black text-center">
                                        Tampak Depan
                                    </span>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => frontInputRef.current?.click()}
                                    className="w-full h-full flex flex-col items-center justify-center gap-2 text-black hover:opacity-75 transition-opacity cursor-pointer"
                                >
                                    <Plus className="w-5 h-5" />
                                    <span className="font-poppins text-[13.5px] font-medium text-center">
                                        Tampak Depan
                                    </span>
                                </button>
                            )}
                        </div>

                        <div className="relative h-[260px] rounded-[23px] border border-[#141937] p-4 flex flex-col items-center justify-between">
                            <input
                                ref={backInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={(e) => handleFileChange('back', e)}
                                className="hidden"
                            />

                            {rawBack ? (
                                <>
                                    <div className="w-full flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setRawBack('');
                                                setBackFile(null);
                                            }}
                                            className="text-[#8C8E8D] hover:text-black transition-colors cursor-pointer"
                                            title="Hapus foto tampak belakang"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                    <div
                                        onClick={() => backInputRef.current?.click()}
                                        className="w-full max-w-[176px] aspect-square rounded-[17px] overflow-hidden bg-[#F5F5F4] cursor-pointer"
                                    >
                                        <img
                                            src={rawBack}
                                            alt="Tampak Belakang"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <span className="font-poppins text-[13.5px] font-medium text-black text-center">
                                        Tampak Belakang
                                    </span>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => backInputRef.current?.click()}
                                    className="w-full h-full flex flex-col items-center justify-center gap-2 text-black hover:opacity-75 transition-opacity cursor-pointer"
                                >
                                    <Plus className="w-5 h-5" />
                                    <span className="font-poppins text-[13.5px] font-medium text-center leading-snug">
                                        Tampak Belakang
                                        <br />
                                        (Opsional)
                                    </span>
                                </button>
                            )}
                        </div>
                    </div>

                    <div>
                        <label className="font-poppins block text-[15px] font-medium text-black mb-1.5">
                            Nama Produk <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                            <select
                                value={selectedProductId}
                                onChange={(e) => setSelectedProductId(e.target.value)}
                                className="w-full h-[40px] rounded-full border border-[#141937] pl-4 pr-11 text-[15px] font-light text-[#090F15] bg-white appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#141937]"
                            >
                                {products.map((prod) => (
                                    <option key={prod.id} value={prod.id}>
                                        {prod.name}
                                    </option>
                                ))}
                                <option value="">+ Produk Baru (Simpan ke Riwayat saja)</option>
                            </select>
                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#141937] text-white flex items-center justify-center">
                                <ChevronDown className="w-4 h-4" />
                            </span>
                        </div>

                        {!selectedProductId && (
                            <input
                                type="text"
                                value={customProductName}
                                onChange={(e) => setCustomProductName(e.target.value)}
                                placeholder="Masukkan nama produk baru..."
                                className="mt-2 w-full h-[38px] rounded-full border border-[#141937] px-4 text-[14px] font-light text-[#090F15] bg-white focus:outline-none focus:ring-1 focus:ring-[#141937]"
                            />
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="font-poppins block text-[14px] font-medium text-black mb-1">
                                Garment Type
                            </label>
                            <input
                                type="text"
                                value={garmentType}
                                onChange={(e) => setGarmentType(e.target.value)}
                                placeholder="short-sleeve work shirt"
                                className="w-full h-[38px] rounded-full border border-[#141937] px-4 text-[14px] font-light text-[#090F15] bg-white focus:outline-none focus:ring-1 focus:ring-[#141937]"
                            />
                        </div>

                        <div>
                            <label className="font-poppins block text-[14px] font-medium text-black mb-1">
                                Color
                            </label>
                            <input
                                type="text"
                                value={color}
                                onChange={(e) => setColor(e.target.value)}
                                placeholder="string black stripes"
                                className="w-full h-[38px] rounded-full border border-[#141937] px-4 text-[14px] font-light text-[#090F15] bg-white focus:outline-none focus:ring-1 focus:ring-[#141937]"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="font-poppins block text-[14px] font-medium text-black mb-1">
                                View
                            </label>
                            <div className="relative">
                                <select
                                    value={view}
                                    onChange={(e) => {
                                        const nextView = e.target.value;
                                        setView(nextView);
                                        setPreviewSide(nextView === 'back' ? 'Belakang' : 'Depan');
                                    }}
                                    className="w-full h-[38px] rounded-full border border-[#141937] pl-4 pr-10 text-[14px] font-light text-[#090F15] bg-white appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#141937]"
                                >
                                    <option value="front">front</option>
                                    <option value="back">back</option>
                                </select>
                                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#141937] text-white flex items-center justify-center">
                                    <ChevronDown className="w-4 h-4" />
                                </span>
                            </div>
                        </div>

                        <div>
                            <label className="font-poppins block text-[14px] font-medium text-black mb-1">
                                Provider
                            </label>
                            <div className="relative">
                                <select
                                    value={provider}
                                    onChange={(e) => setProvider(e.target.value)}
                                    className="w-full h-[38px] rounded-full border border-[#141937] pl-4 pr-10 text-[14px] font-light text-[#090F15] bg-white appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#141937]"
                                >
                                    <option value="">Default (.env / Kosong)</option>
                                    <option value="huggingface">huggingface</option>
                                    <option value="cloudflare">cloudflare</option>
                                </select>
                                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#141937] text-white flex items-center justify-center">
                                    <ChevronDown className="w-4 h-4" />
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                        <div>
                            <label className="font-poppins block text-[14px] font-medium text-black mb-1">
                                Seed (0 - 2147483647)
                            </label>
                            <input
                                type="number"
                                min={0}
                                max={2147483647}
                                value={seed}
                                onChange={(e) => setSeed(e.target.value)}
                                placeholder="Opsional (Hugging Face)"
                                className="w-full h-[38px] rounded-full border border-[#141937] px-4 text-[14px] font-light text-[#090F15] bg-white focus:outline-none focus:ring-1 focus:ring-[#141937]"
                            />
                        </div>

                        <label className="h-[38px] flex items-center gap-2.5 px-2 cursor-pointer select-none font-poppins text-[14px] font-medium text-black">
                            <input
                                type="checkbox"
                                checked={force}
                                onChange={(e) => setForce(e.target.checked)}
                                className="w-4 h-4 rounded border-[#141937] accent-[#141937] cursor-pointer"
                            />
                            <span>Force (Generate ulang)</span>
                        </label>
                    </div>

                    <div>
                        <label className="font-poppins block text-[14px] font-medium text-black mb-1">
                            Extra Notes
                        </label>
                        <input
                            type="text"
                            value={extraNotes}
                            onChange={(e) => setExtraNotes(e.target.value)}
                            placeholder="Catatan tambahan (opsional)..."
                            className="w-full h-[38px] rounded-full border border-[#141937] px-4 text-[14px] font-light text-[#090F15] bg-white focus:outline-none focus:ring-1 focus:ring-[#141937]"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={handleGenerate}
                        disabled={isGenerating}
                        className="font-poppins w-full h-[42px] rounded-full bg-[#141937] text-white text-[17px] font-medium inline-flex items-center justify-center gap-2.5 hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
                    >
                        {isGenerating ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Membuat mockup... {formatTimer(elapsedSec)}</span>
                            </>
                        ) : (
                            <>
                                <span>Generate Mockup AI</span>
                                <Sparkles className="w-4 h-4" />
                            </>
                        )}
                    </button>
                </div>

                <div className="min-w-0 overflow-hidden bg-white rounded-[20px] p-6 sm:p-[30px] flex flex-col gap-5">
                    <h2 className="font-poppins w-full text-xl sm:text-[25px] font-medium text-black leading-none">
                        2. Hasil Mockup Katalog
                    </h2>

                    <div className="w-full min-w-0 flex flex-wrap items-center justify-between gap-2">
                        <span
                            className={`font-poppins text-[11px] font-medium px-2.5 py-0.5 rounded-full shrink-0 ${
                                isLocalFallback
                                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                    : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            }`}
                        >
                            {isLocalFallback ? 'Pratinjau lokal — BUKAN hasil AI' : 'Hasil AI'}
                        </span>

                        {!isLocalFallback && mockupMeta?.provider && (
                            <span className="font-poppins text-[11px] text-[#8C8E8D] truncate max-w-full">
                                {mockupMeta.provider}
                                {mockupMeta.seed !== null && mockupMeta.seed !== undefined
                                    ? ` • seed ${mockupMeta.seed}`
                                    : ''}
                                {mockupMeta.status ? ` • ${mockupMeta.status}` : ''}
                            </span>
                        )}
                    </div>

                    <div className="w-full flex justify-center">
                        <div className="h-[30px] rounded-full border border-[#141937] p-1 inline-flex items-center gap-1">
                            {['Depan', 'Belakang'].map((side) => {
                                const active = previewSide === side;
                                return (
                                    <button
                                        key={side}
                                        type="button"
                                        onClick={() => {
                                            setPreviewSide(side);
                                            setView(side === 'Belakang' ? 'back' : 'front');
                                            setImageLoadError(false);
                                        }}
                                        className={`font-poppins px-4 h-full rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                                            active
                                                ? 'bg-[#141937] text-white'
                                                : 'text-[#141937] hover:bg-[#141937]/5'
                                        }`}
                                    >
                                        {side}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="relative w-full h-[280px] sm:h-[320px] lg:flex-1 lg:min-h-[320px] rounded-[23px] border border-[#141937] bg-white overflow-hidden">
                        <div className="absolute inset-4 flex items-center justify-center">
                            {isGenerating ? (
                                <div className="flex flex-col items-center gap-2 text-[#141937] px-2">
                                    <Loader2 className="w-7 h-7 animate-spin" />
                                    <p className="font-poppins text-xs text-[#8C8E8D] text-center">
                                        {statusNote || 'Merapikan latar & pencahayaan studio...'}{' '}
                                        ({formatTimer(elapsedSec)})
                                    </p>
                                </div>
                            ) : imageLoadError ? (
                                <div className="flex flex-col items-center gap-2 text-center px-4">
                                    <p className="font-poppins text-xs text-red-700">
                                        Gambar tidak bisa dimuat.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setImageLoadError(false);
                                            handleGenerate();
                                        }}
                                        className="font-poppins px-3 py-1 rounded-full bg-[#141937] text-white text-xs cursor-pointer"
                                    >
                                        Coba lagi
                                    </button>
                                </div>
                            ) : activePreviewImage ? (
                                <img
                                    src={activePreviewImage}
                                    alt={`Hasil Mockup ${previewSide}`}
                                    onError={() => setImageLoadError(true)}
                                    className="max-w-full max-h-full w-auto h-auto object-contain rounded-[14px]"
                                />
                            ) : (
                                <p className="font-poppins text-xs text-[#8C8E8D] text-center px-4">
                                    {previewSide === 'Belakang'
                                        ? 'Belum ada foto tampak belakang. Unggah di slot kanan lalu klik Generate Mockup AI.'
                                        : 'Belum ada hasil mockup. Unggah foto produk lalu klik Generate Mockup AI.'}
                                </p>
                            )}
                        </div>
                    </div>

                    {statusNote && !isGenerating && (
                        <div className="w-full rounded-[14px] bg-red-50 border border-red-200 p-3 flex flex-col items-center gap-2 text-center">
                            <p className="font-poppins text-[11.5px] text-red-700 break-words w-full">
                                {statusNote}
                            </p>
                            {isLocalFallback && (
                                <button
                                    type="button"
                                    onClick={handleGenerate}
                                    className="font-poppins px-3.5 py-1 rounded-full bg-[#141937] text-white text-xs font-medium hover:opacity-90 cursor-pointer"
                                >
                                    Coba lagi
                                </button>
                            )}
                        </div>
                    )}

                    <div className="w-full flex flex-wrap items-center justify-center gap-2.5 pt-1">
                        <button
                            type="button"
                            onClick={handleDownloadPng}
                            disabled={!activePreviewImage}
                            className="font-poppins px-4 py-2 rounded-full border border-[#121934] text-[#121934] text-[14px] sm:text-[15px] font-medium inline-flex items-center gap-1.5 hover:bg-[#121934]/5 disabled:opacity-40 transition-colors cursor-pointer"
                        >
                            <Download className="w-3.5 h-3.5" />
                            <span>Unduh PNG</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleSaveMockup}
                            disabled={!generatedMockup.front && !generatedMockup.back}
                            className="font-poppins px-5 py-2 rounded-full bg-[#121934] text-white text-[14px] sm:text-[15px] font-medium inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer"
                        >
                            {saveSuccess ? (
                                <>
                                    <Check className="w-4 h-4" />
                                    <span>Tersimpan!</span>
                                </>
                            ) : (
                                <span>Simpan Mockup</span>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            <div className="min-w-0 bg-white rounded-[20px] p-6 sm:p-[30px] space-y-5">
                <h2 className="font-poppins text-xl sm:text-[25px] font-medium text-black leading-none">
                    Riwayat Mockup Terbaru
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {history.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => handleLoadFromHistory(item)}
                            className="min-w-0 flex items-center gap-3 p-2.5 rounded-[20px] border border-black text-left hover:bg-[#E1E1D9]/35 transition-colors cursor-pointer"
                        >
                            <div className="w-[74px] h-[74px] rounded-[11px] border border-[#8C8E8D] p-[5px] shrink-0 bg-white">
                                <img
                                    src={item.front || item.back}
                                    alt={item.label}
                                    className="w-full h-full object-cover rounded-[7px]"
                                />
                            </div>
                            <div className="min-w-0 font-poppins">
                                <p className="text-[14px] font-medium text-[#090F15] truncate">
                                    {item.label}
                                </p>
                                <p className="text-[11px] text-[#8C8E8D] mt-1">
                                    Klik untuk pratinjau
                                </p>
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}