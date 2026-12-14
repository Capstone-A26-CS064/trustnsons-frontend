import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
    Check,
    Lock,
    Minus,
    Plus,
    Ruler,
    ShoppingCart,
    Sparkles,
    X,
} from 'lucide-react';
import AiSizeAdvisorModal from '../../components/common/AiSizeAdvisorModal';
import { useCart } from '../../context/CartContext';
import { useOrders } from '../../context/OrderContext';
import { useAuth } from '../../context/AuthContext';
import { getSizeChartByProduct } from '../../data/mockData';
import { inferColorFromName } from '../../utils/productApi';

const FLIP_THRESHOLD = 35;
const COLOR_OPTIONS = ['Hitam', 'Putih', 'Navy', 'Abu-abu', 'Cream'];

export default function ProductDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { addToCart } = useCart();
    const { products, productsLoading } = useOrders();
    const { user } = useAuth();

    const product = products.find((p) => String(p.id) === String(id));

    const [selectedSize, setSelectedSize] = useState('');
    const [fallbackColor, setFallbackColor] = useState('Hitam');
    const [qty, setQty] = useState(1);
    const [addedToast, setAddedToast] = useState(false);
    const [isAiOpen, setIsAiOpen] = useState(false);
    const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);

    // State 3D Flip + Drag Foto Produk
    const [rotation, setRotation] = useState(0);
    const [dragOffset, setDragOffset] = useState(0);
    const [isDragging, setIsDragging] = useState(false);

    const startXRef = useRef(0);
    const dragOffsetRef = useRef(0);

    // Reset state saat pindah produk
    useEffect(() => {
        if (!product) return;
        const prodSizes = product.sizes || ['S', 'M', 'L', 'XL'];
        const variants = product.variants || {};
        const firstAvailable = prodSizes.find((s) => Number(variants[s] || 0) > 0) || '';
        setSelectedSize(firstAvailable);
        setQty(firstAvailable ? 1 : 0);
        setRotation(0);
        setDragOffset(0);
        setAddedToast(false);
    }, [product?.id]);

    if (!product && productsLoading) {
        return <div className="min-h-screen bg-white pt-40 text-center">Memuat produk...</div>;
    }

    if (!product) {
        return (
            <div className="min-h-screen bg-white pt-40 pb-20 px-6 text-center">
                <h1 className="font-poppins text-3xl font-bold text-[#090F15]">
                    Produk tidak ditemukan
                </h1>
                <p className="text-sm text-[#8C8E8D] mt-2">
                    Produk mungkin sudah dihapus atau tautan tidak sesuai.
                </p>
                <Link
                    to="/katalog"
                    className="mt-6 inline-block px-7 py-2.5 rounded-full bg-[#131836] text-white text-sm font-medium hover:opacity-90 transition-opacity"
                >
                    Kembali ke Katalog
                </Link>
            </div>
        );
    }

    const sizes = product.sizes || ['S', 'M', 'L', 'XL'];
    const variants = product.variants || { S: 0, M: 0, L: 0, XL: 0 };
    const maxStock = selectedSize ? Number(variants[selectedSize] || 0) : 0;
    const totalStock = Object.values(variants).reduce((sum, n) => sum + Number(n || 0), 0);
    const activeSizeChart = getSizeChartByProduct(product);

    const frontImg = product.image || product.images?.[0] || '';
    const backImg = product.backImage || product.images?.[1] || frontImg;
    const formattedPrice = `Rp ${Number(product.price || 0).toLocaleString('id-ID')}`;
    const productColor = inferColorFromName(product.name, product.color);
    const activeColor = productColor || fallbackColor;

    const activeSlide = Math.abs(Math.round(rotation / 180)) % 2;
    const dragAngle = (dragOffset / 200) * 180;
    const currentRotation = rotation + dragAngle;

    // Handler Drag-to-Flip
    const handlePointerDown = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        startXRef.current = e.clientX;
        dragOffsetRef.current = 0;
        setIsDragging(true);
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startXRef.current;
        const clamped = Math.max(-220, Math.min(220, dx));
        dragOffsetRef.current = clamped;
        setDragOffset(clamped);
    };

    const finishDrag = (e) => {
        if (!isDragging) return;
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }

        const dx = dragOffsetRef.current;
        setIsDragging(false);
        setDragOffset(0);
        dragOffsetRef.current = 0;

        if (Math.abs(dx) >= FLIP_THRESHOLD) {
            setRotation((prev) => prev + (dx > 0 ? 180 : -180));
        }
    };

    const handleDotClick = (targetSlide) => {
        if (targetSlide === activeSlide) return;
        setRotation((prev) => prev + (targetSlide === 1 ? 180 : -180));
    };

    const handleAddToCart = () => {
        if (!user) {
            navigate('/login', {
                state: {
                    from: location.pathname,
                    notice: 'Masuk terlebih dahulu untuk menambahkan produk ke keranjang dan berbelanja.',
                },
            });
            return;
        }
        if (!selectedSize || !activeColor || maxStock === 0 || qty < 1) return;
        addToCart({ ...product, color: activeColor }, selectedSize, qty);
        setAddedToast(true);
        setTimeout(() => setAddedToast(false), 2500);
    };

    const handleAiRecommend = (recommendedSize) => {
        if (sizes.includes(recommendedSize) && Number(variants[recommendedSize] || 0) > 0) {
            setSelectedSize(recommendedSize);
            setQty(1);
        }
    };

    return (
        <div className="bg-white min-h-screen pt-[125px] sm:pt-[148px] pb-20 px-6">
            <div className="max-w-[1212px] mx-auto">
                {/* Breadcrumb */}
                <nav aria-label="Breadcrumb" className="mb-8 px-1">
                    <div className="inline-flex items-center gap-1.5 text-[15px] text-[#B3B3B3]">
                        <Link to="/katalog" className="underline hover:text-[#090F15] transition-colors">
                            Katalog
                        </Link>
                        <span>/</span>
                        <span className="underline">{product.name}</span>
                    </div>
                </nav>

                {/* Konten Utama 2 Kolom */}
                <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-10 lg:gap-[50px]">
                    {/* KIRI: Kartu Foto Produk 3D Flip */}
                    <div className="w-full max-w-[480px] h-[440px] sm:h-[576px] bg-white rounded-[50px] shadow-[0_10px_100px_rgba(0,0,0,0.22)] flex flex-col items-center justify-between pt-8 pb-6 px-6 shrink-0">
                        {/* Area Geser untuk 3D Flip */}
                        <div
                            role="region"
                            aria-label={`Geser foto ${product.name} untuk melihat sisi depan dan belakang`}
                            tabIndex={0}
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={finishDrag}
                            onPointerCancel={finishDrag}
                            onKeyDown={(e) => {
                                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                                    setRotation((prev) => prev + (e.key === 'ArrowRight' ? 180 : -180));
                                }
                            }}
                            style={{ perspective: '1200px', touchAction: 'pan-y' }}
                            className="flex-1 w-full flex items-center justify-center overflow-hidden select-none cursor-grab active:cursor-grabbing outline-none"
                        >
                            <div
                                style={{
                                    transform: `rotateY(${currentRotation}deg)`,
                                    transformStyle: 'preserve-3d',
                                    transition: isDragging
                                        ? 'none'
                                        : 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                                }}
                                className="relative w-[290px] h-[290px] sm:w-[410px] sm:h-[410px]"
                            >
                                {/* Sisi Depan */}
                                <div
                                    style={{
                                        backfaceVisibility: 'hidden',
                                        WebkitBackfaceVisibility: 'hidden',
                                    }}
                                    className="absolute inset-0 flex items-center justify-center"
                                >
                                    <img
                                        src={frontImg}
                                        alt={`${product.name} tampak depan`}
                                        draggable={false}
                                        className="w-full h-full object-contain pointer-events-none"
                                    />
                                </div>

                                {/* Sisi Belakang */}
                                <div
                                    style={{
                                        backfaceVisibility: 'hidden',
                                        WebkitBackfaceVisibility: 'hidden',
                                        transform: 'rotateY(180deg)',
                                    }}
                                    className="absolute inset-0 flex items-center justify-center"
                                >
                                    <img
                                        src={backImg}
                                        alt={`${product.name} tampak belakang`}
                                        draggable={false}
                                        className="w-full h-full object-contain pointer-events-none"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* 2 Titik Indikator Bulat Sempurna (SVG Vector) */}
                        <div className="flex items-center justify-center gap-2 pt-2 shrink-0">
                            {[0, 1].map((idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => handleDotClick(idx)}
                                    aria-label={idx === 0 ? 'Tampak depan' : 'Tampak belakang'}
                                    className="appearance-none p-1 m-0 border-0 bg-transparent leading-none flex items-center justify-center shrink-0 cursor-pointer group"
                                >
                                    <svg
                                        width="10"
                                        height="10"
                                        viewBox="0 0 10 10"
                                        shapeRendering="geometricPrecision"
                                        className="block shrink-0"
                                        aria-hidden="true"
                                    >
                                        <circle
                                            cx="5"
                                            cy="5"
                                            r="5"
                                            className={`transition-colors ${activeSlide === idx
                                                ? 'fill-[#262E36]'
                                                : 'fill-[#D9D9D9] group-hover:fill-[#9CA3AF]'
                                                }`}
                                        />
                                    </svg>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* KANAN: Detail, Pilih Ukuran, Jumlah, CTA & Deskripsi */}
                    <div className="w-full max-w-[547px] pt-1">
                        <div>
                            <h1 className="font-poppins text-3xl sm:text-[41px] font-bold leading-[1.1] tracking-[-0.56px] text-[#090F15]">
                                {product.name}
                            </h1>
                            <p className="mt-4 text-2xl sm:text-[29px] font-light leading-none tracking-[-0.3px] text-[#090F15]">
                                {formattedPrice}
                            </p>
                            {productColor ? (
                                <p className="mt-3 text-xs sm:text-[13.5px] font-poppins text-[#8C8E8D]">
                                    Warna:{' '}
                                    <span className="font-semibold text-[#131836]">
                                        {productColor}
                                    </span>
                                </p>
                            ) : (
                                <div className="mt-4">
                                    <span className="block text-xs font-poppins font-bold text-[#1E1E1E] mb-2">
                                        Pilih Warna*
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                        {COLOR_OPTIONS.map((c) => (
                                            <button
                                                key={c}
                                                type="button"
                                                onClick={() => setFallbackColor(c)}
                                                className={`px-3.5 py-1.5 rounded-full text-xs font-poppins font-medium border transition-colors cursor-pointer ${
                                                    fallbackColor === c
                                                        ? 'bg-[#131836] text-white border-[#131836]'
                                                        : 'bg-white text-[#131836] border-[#D3D1CE] hover:border-[#131836]'
                                                }`}
                                            >
                                                {c}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Header Pilih Ukuran + Size Guide + AI Size Advisor */}
                        <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
                            <span className="text-[16px] font-bold text-[#1E1E1E]">Pilih Ukuran</span>

                            <div className="flex items-center gap-4 sm:gap-7">
                                <button
                                    type="button"
                                    onClick={() => setIsSizeGuideOpen(true)}
                                    className="inline-flex items-center gap-1.5 text-[12px] text-[#B3B3B3] hover:text-[#1E1E1E] transition-colors cursor-pointer"
                                >
                                    <Ruler className="w-4 h-4 text-[#1E1E1E]" strokeWidth={1.7} />
                                    <span className="underline">Size Guide</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setIsAiOpen(true)}
                                    className="font-poppins inline-flex items-center justify-center gap-1.5 h-[22px] px-2.5 rounded-full border border-black text-[10px] font-normal text-[#151B3B] hover:bg-[#151B3B] hover:text-white transition-colors cursor-pointer"
                                >
                                    <span>AI Size Advisor</span>
                                    <Sparkles className="w-2.5 h-2.5" strokeWidth={1.8} />
                                </button>
                            </div>
                        </div>

                        {/* Pil Ukuran Kapsul Dinamis */}
                        <div
                            className={`mt-5 grid gap-[10.5px] ${sizes.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'
                                }`}
                        >
                            {sizes.map((size) => {
                                const stock = Number(variants[size] || 0);
                                const isSelected = selectedSize === size && stock > 0;
                                const isOutOfStock = stock === 0;

                                return (
                                    <button
                                        key={size}
                                        type="button"
                                        disabled={isOutOfStock}
                                        onClick={() => {
                                            setSelectedSize(size);
                                            setQty(1);
                                        }}
                                        className={`h-[60px] rounded-full flex flex-col items-center justify-center leading-tight transition-all ${isOutOfStock
                                            ? 'bg-white border border-[#D3D1CE]/50 text-[#1A1B16]/50 cursor-not-allowed'
                                            : isSelected
                                                ? 'bg-[#131836] border border-[#131836] text-white cursor-pointer'
                                                : 'bg-white border border-[#D3D1CE] text-[#1A1B16] hover:border-[#131836] cursor-pointer'
                                            }`}
                                    >
                                        <span className="text-[12.5px] font-bold">{size}</span>
                                        <span className="text-[12.3px] font-light mt-0.5">
                                            {isOutOfStock ? 'Habis' : `Stok: ${stock}`}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Baris Jumlah */}
                        <div className="mt-7 flex items-center justify-between gap-4">
                            <span className="text-[16px] font-bold text-[#1E1E1E]">Jumlah</span>

                            <div className="w-[197px] h-[53px] rounded-full border border-[#D3D1CE] px-[5px] flex items-center justify-between">
                                <button
                                    type="button"
                                    disabled={!selectedSize || qty <= 1}
                                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                                    aria-label="Kurangi jumlah"
                                    className="w-[43px] h-[43px] rounded-full bg-[#1A1B16] text-white flex items-center justify-center shrink-0 hover:opacity-85 disabled:opacity-35 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                                >
                                    <Minus className="w-5 h-5" strokeWidth={2.2} />
                                </button>

                                <span className="text-[16px] font-bold text-[#1E1E1E] select-none">
                                    {qty}
                                </span>

                                <button
                                    type="button"
                                    disabled={!selectedSize || qty >= maxStock}
                                    onClick={() => setQty((q) => Math.min(maxStock, q + 1))}
                                    aria-label="Tambah jumlah"
                                    className="w-[43px] h-[43px] rounded-full bg-[#1A1B16] text-white flex items-center justify-center shrink-0 hover:opacity-85 disabled:opacity-35 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                                >
                                    <Plus className="w-5 h-5" strokeWidth={2.2} />
                                </button>
                            </div>
                        </div>

                        {/* Tombol Tambah ke Keranjang / Masuk untuk Membeli */}
                        <div className="mt-7">
                            <button
                                type="button"
                                disabled={user ? !selectedSize || maxStock === 0 || qty < 1 : totalStock === 0}
                                onClick={handleAddToCart}
                                className="w-full h-[42px] rounded-full bg-[#131836] text-white text-[16px] font-bold flex items-center justify-center gap-2.5 hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                            >
                                {!user ? (
                                    <>
                                        <Lock className="w-4 h-4" strokeWidth={2.2} />
                                        <span>{totalStock === 0 ? 'Stok Habis' : 'Masuk untuk Membeli'}</span>
                                    </>
                                ) : addedToast ? (
                                    <>
                                        <Check className="w-5 h-5" strokeWidth={2.5} />
                                        <span>Masuk ke Keranjang!</span>
                                    </>
                                ) : (
                                    <>
                                        <span>
                                            {totalStock === 0 ? 'Stok Habis' : 'Tambah ke Keranjang'}
                                        </span>
                                        <ShoppingCart className="w-[19px] h-[19px]" strokeWidth={2} />
                                    </>
                                )}
                            </button>

                            {addedToast && (
                                <button
                                    type="button"
                                    onClick={() => navigate('/keranjang')}
                                    className="mt-2.5 w-full text-center text-xs font-semibold text-[#131836] underline cursor-pointer"
                                >
                                    Lihat Keranjang &amp; Lanjut Checkout →
                                </button>
                            )}
                        </div>

                        {/* Deskripsi Produk */}
                        <div className="mt-7">
                            <h2 className="text-[16px] font-bold text-[#1E1E1E] mb-4">
                                Deskripsi Produk
                            </h2>

                            <div className="w-full min-h-[129px] rounded-[19px] border border-[#D3D1CE] px-5 py-4 text-[13px] font-light text-[#1A1B16] leading-relaxed">
                                <p>{product.description || 'Belum ada deskripsi untuk produk ini.'}</p>

                                {(product.material || product.fit) && (
                                    <div className="mt-3 pt-2.5 border-t border-[#D3D1CE]/60 flex flex-wrap gap-x-6 gap-y-1 text-[12px]">
                                        {product.material && (
                                            <span>
                                                <strong className="font-semibold">Bahan:</strong> {product.material}
                                            </span>
                                        )}
                                        {product.fit && (
                                            <span>
                                                <strong className="font-semibold">Potongan:</strong> {product.fit}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal AI Size Advisor */}
            <AiSizeAdvisorModal
                isOpen={isAiOpen}
                onClose={() => setIsAiOpen(false)}
                sizeChart={activeSizeChart}
                onRecommend={handleAiRecommend}
            />

            {/* Modal Size Guide */}
            {/* Modal Size Guide */}
            {isSizeGuideOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
                    onClick={() => setIsSizeGuideOpen(false)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-[440px] bg-white rounded-[20px] shadow-[0_20px_50px_rgba(0,0,0,0.25)] p-6 relative"
                    >
                        <button
                            type="button"
                            onClick={() => setIsSizeGuideOpen(false)}
                            aria-label="Tutup Size Guide"
                            className="absolute top-5 right-5 text-[#8C8E8D] hover:text-black cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="flex items-center gap-2.5 mb-4 pr-6">
                            <Ruler className="w-5 h-5 text-[#131836] shrink-0" />
                            <h2 className="font-poppins text-xl font-bold text-[#090F15]">
                                Size Guide — {product.name}
                            </h2>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-center">
                                <thead className="border-b border-[#D3D1CE] text-[#8C8E8D] text-xs uppercase">
                                    <tr>
                                        <th className="py-2.5 text-left">Size</th>
                                        <th className="py-2.5">Lebar Dada</th>
                                        <th className="py-2.5">Panjang</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#D3D1CE]/50 text-[#090F15]">
                                    {activeSizeChart.map((row) => (
                                        <tr key={row.size}>
                                            <td className="py-2.5 font-bold text-left">{row.size}</td>
                                            <td className="py-2.5">{row.chest}</td>
                                            <td className="py-2.5">{row.length}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <p className="mt-4 text-[11px] text-[#8C8E8D]">
                            *Semua ukuran dalam cm dengan toleransi jahitan ±1–2 cm.
                        </p>

                        <button
                            type="button"
                            onClick={() => {
                                setIsSizeGuideOpen(false);
                                setIsAiOpen(true);
                            }}
                            className="mt-4 w-full h-[38px] rounded-full bg-[#131836] text-white text-xs font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
                        >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Bingung pilih ukuran? Coba AI Size Advisor</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}