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

function extractMockupUrls(responseData, fallbackFront, fallbackBack) {
    const payload = responseData?.data ?? responseData ?? {};

    const imagesArray = Array.isArray(payload.images)
        ? payload.images
        : Array.isArray(payload.photos)
            ? payload.photos
            : [];

    const frontUrl =
        payload.front_image_url ||
        payload.frontImageUrl ||
        payload.front_url ||
        payload.frontUrl ||
        payload.front ||
        payload.image_url ||
        payload.imageUrl ||
        payload.url ||
        imagesArray[0] ||
        fallbackFront;

    const backUrl =
        payload.back_image_url ||
        payload.backImageUrl ||
        payload.back_url ||
        payload.backUrl ||
        payload.back ||
        imagesArray[1] ||
        fallbackBack ||
        '';

    return { frontUrl, backUrl };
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
    const [statusNote, setStatusNote] = useState('');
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

    const selectedProduct = products.find((p) => p.id === selectedProductId);
    const effectiveProductName =
        selectedProduct?.name || customProductName.trim() || 'Produk Baru TNS';

    const handleFileChange = (side, e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            alert('Ukuran foto maksimal 5MB.');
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
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const handleGenerate = async () => {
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
        setStatusNote('Menyiapkan file & mengirim ke AI Mockup Service...');

        const activeView = view || (previewSide === 'Belakang' ? 'back' : 'front');
        const parsedSeed =
            seed !== '' && !Number.isNaN(Number(seed))
                ? Math.min(2147483647, Math.max(0, Math.floor(Number(seed))))
                : undefined;

        const resolvedFrontFile =
            frontFile || (await resolveImageToFile(rawFront, 'front-mockup.png'));
        const resolvedBackFile =
            backFile ||
            (rawBack ? await resolveImageToFile(rawBack, 'back-mockup.png') : null);

        if (!resolvedFrontFile) {
            setIsGenerating(false);
            setStatusNote(
                'Gagal membaca file gambar tampak depan. Silakan unggah ulang file gambar.'
            );
            return;
        }

        try {
            const formData = new FormData();
            formData.append('photos', resolvedFrontFile);
            if (resolvedBackFile) {
                formData.append('photos', resolvedBackFile);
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
            const resultUrls = extractMockupUrls(res.data, rawFront, rawBack);

            setGeneratedMockup({
                front: resultUrls.frontUrl,
                back: resultUrls.backUrl,
                productName: effectiveProductName,
            });
            setPreviewSide(activeView === 'back' ? 'Belakang' : 'Depan');
            setStatusNote('');
        } catch (primaryError) {
            const isUrlFront =
                typeof rawFront === 'string' &&
                (rawFront.startsWith('http://') || rawFront.startsWith('https://'));

            if (isUrlFront) {
                try {
                    const applyRes = await aiApi.applyMockup({
                        product_id: selectedProductId || undefined,
                        product_name: effectiveProductName,
                        mockup_image_url: rawFront,
                        garment_type: garmentType.trim() || undefined,
                        color: color.trim() || undefined,
                        view: activeView,
                        extra_notes: extraNotes.trim() || undefined,
                        provider: provider.trim() || undefined,
                        force,
                        seed: parsedSeed,
                    });
                    const applyUrls = extractMockupUrls(
                        applyRes.data,
                        rawFront,
                        rawBack
                    );

                    setGeneratedMockup({
                        front: applyUrls.frontUrl,
                        back: applyUrls.backUrl,
                        productName: effectiveProductName,
                    });
                    setPreviewSide(activeView === 'back' ? 'Belakang' : 'Depan');
                    setStatusNote('');
                    setIsGenerating(false);
                    return;
                } catch {
                    // lanjut ke pemrosesan studio lokal
                }
            }

            const processedFront = await processImageToStudioPng(rawFront);
            const processedBack = rawBack
                ? await processImageToStudioPng(rawBack)
                : '';

            setGeneratedMockup({
                front: processedFront,
                back: processedBack,
                productName: effectiveProductName,
            });
            setPreviewSide('Depan');
            setStatusNote(
                `${getErrorMessage(primaryError)} — menggunakan pemrosesan studio lokal.`
            );
        } finally {
            setIsGenerating(false);
        }
    };

    const handleDownloadPng = () => {
        const activeSrc =
            previewSide === 'Depan' ? generatedMockup.front : generatedMockup.back;
        if (!activeSrc) return;

        const link = document.createElement('a');
        link.href = activeSrc;
        const safeName = (generatedMockup.productName || 'mockup-tns')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');
        link.download = `${safeName}-${previewSide.toLowerCase()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleSaveMockup = async () => {
        if (!generatedMockup.front) return;

        const label =
            selectedProduct?.name || generatedMockup.productName || 'Mockup TNS';
        const newItem = {
            id: `mockup-${Date.now()}`,
            productId: selectedProduct?.id || '',
            label,
            front: generatedMockup.front,
            back: generatedMockup.back || generatedMockup.front,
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
                        image: generatedMockup.front,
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
        setSaveSuccess(false);
        setStatusNote('');
    };

    const activePreviewImage =
        previewSide === 'Depan' ? generatedMockup.front : generatedMockup.back;

    return (
        <div className="space-y-8">
            <div className="font-poppins">
                <h1 className="text-3xl sm:text-[34px] font-medium text-black leading-tight">
                    AI Mockup Generator
                </h1>
                <p className="text-sm text-black font-light mt-1">
                    Ubah foto baju mentah menjadi foto katalog profesional secara otomatis.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.43fr_1fr] gap-7 items-stretch">
                <div className="bg-white rounded-[20px] p-6 sm:p-[30px] flex flex-col justify-between gap-5">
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
                                        className="w-[176px] h-[176px] rounded-[17px] overflow-hidden bg-[#F5F5F4] cursor-pointer"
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
                                        className="w-[176px] h-[176px] rounded-[17px] overflow-hidden bg-[#F5F5F4] cursor-pointer"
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
                                <span>Memproses Mockup...</span>
                            </>
                        ) : (
                            <>
                                <span>Generate Mockup AI</span>
                                <Sparkles className="w-4 h-4" />
                            </>
                        )}
                    </button>
                </div>

                <div className="bg-white rounded-[20px] p-6 sm:p-[30px] flex flex-col items-center justify-between gap-6">
                    <h2 className="font-poppins w-full text-xl sm:text-[25px] font-medium text-black leading-none">
                        2. Hasil Mockup Katalog
                    </h2>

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

                    <div className="w-full h-[261px] rounded-[23px] border border-[#141937] p-4 flex items-center justify-center bg-white overflow-hidden">
                        {isGenerating ? (
                            <div className="flex flex-col items-center gap-2 text-[#141937]">
                                <Loader2 className="w-7 h-7 animate-spin" />
                                <p className="font-poppins text-xs text-[#8C8E8D]">
                                    {statusNote || 'Merapikan latar & pencahayaan studio...'}
                                </p>
                            </div>
                        ) : activePreviewImage ? (
                            <img
                                src={activePreviewImage}
                                alt={`Hasil Mockup ${previewSide}`}
                                className="max-w-full max-h-full object-contain rounded-[14px]"
                            />
                        ) : (
                            <p className="font-poppins text-xs text-[#8C8E8D] text-center px-4">
                                {previewSide === 'Belakang'
                                    ? 'Belum ada foto tampak belakang. Unggah di slot kanan lalu klik Generate Mockup AI.'
                                    : 'Belum ada hasil mockup. Unggah foto produk lalu klik Generate Mockup AI.'}
                            </p>
                        )}
                    </div>

                    {statusNote && !isGenerating && (
                        <p className="w-full font-poppins text-[11px] text-[#8C8E8D] text-center">
                            {statusNote}
                        </p>
                    )}

                    <div className="w-full flex items-center justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={handleDownloadPng}
                            disabled={!activePreviewImage}
                            className="font-poppins px-4 py-2 rounded-full border border-[#121934] text-[#121934] text-[15px] font-medium inline-flex items-center gap-1.5 hover:bg-[#121934]/5 disabled:opacity-40 transition-colors cursor-pointer"
                        >
                            <Download className="w-3.5 h-3.5" />
                            <span>Unduh PNG</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleSaveMockup}
                            disabled={!generatedMockup.front}
                            className="font-poppins px-5 py-2 rounded-full bg-[#121934] text-white text-[15px] font-medium inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer"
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

            <div className="bg-white rounded-[20px] p-6 sm:p-[30px] space-y-5">
                <h2 className="font-poppins text-xl sm:text-[25px] font-medium text-black leading-none">
                    Riwayat Mockup Terbaru
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {history.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => handleLoadFromHistory(item)}
                            className="flex items-center gap-3 p-2.5 rounded-[20px] border border-black text-left hover:bg-[#E1E1D9]/35 transition-colors cursor-pointer"
                        >
                            <div className="w-[74px] h-[74px] rounded-[11px] border border-[#8C8E8D] p-[5px] shrink-0 bg-white">
                                <img
                                    src={item.front}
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