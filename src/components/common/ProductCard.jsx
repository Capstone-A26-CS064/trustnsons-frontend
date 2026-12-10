import { useEffect, useRef, useState } from 'react'; import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

const FLIP_THRESHOLD = 35;

export default function ProductCard({ product }) {
    const { addToCart } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const sizes = product.sizes || ['S', 'M', 'L', 'XL'];
    const variants = product.variants || { S: 1, M: 1, L: 1, XL: 1 };
    const totalStock = Object.values(variants).reduce((sum, n) => sum + Number(n || 0), 0);
    const isAvailable = totalStock > 0;

    const firstAvailableSize = sizes.find((s) => (variants[s] ?? 0) > 0) || sizes[0];
    const [selectedSize, setSelectedSize] = useState(firstAvailableSize);
    useEffect(() => {
        if ((variants[selectedSize] ?? 0) <= 0) {
            setSelectedSize(firstAvailableSize);
        }
    }, [variants, selectedSize, firstAvailableSize]);
    const [justAdded, setJustAdded] = useState(false);

    // State 3D Flip + Drag
    const [rotation, setRotation] = useState(0);
    const [dragOffset, setDragOffset] = useState(0);
    const [isDragging, setIsDragging] = useState(false);

    const startXRef = useRef(0);
    const dragOffsetRef = useRef(0);
    const hasDraggedRef = useRef(false);

    const activeSlide = Math.abs(Math.round(rotation / 180)) % 2;

    const frontImg = product.image || product.images?.[0] || '';
    const backImg = product.backImage || product.images?.[1] || frontImg;
    const formattedPrice = `Rp ${Number(product.price || 0).toLocaleString('id-ID')}`;

    const dragAngle = (dragOffset / 160) * 180;
    const currentRotation = rotation + dragAngle;

    const handleQuickAdd = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isAvailable || (variants[selectedSize] ?? 0) <= 0) return;

        if (!user) {
            navigate('/login', {
                state: {
                    from: location.pathname,
                    notice: 'Masuk terlebih dahulu untuk menambahkan produk ke keranjang.',
                },
            });
            return;
        }

        addToCart(product, selectedSize, 1);
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1200);
    };

    const handleDotClick = (targetSlide) => {
        if (targetSlide === activeSlide) return;
        setRotation((prev) => prev + (targetSlide === 1 ? 180 : -180));
    };

    const handlePointerDown = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        startXRef.current = e.clientX;
        dragOffsetRef.current = 0;
        hasDraggedRef.current = false;
        setIsDragging(true);
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startXRef.current;
        if (Math.abs(dx) > 6) {
            hasDraggedRef.current = true;
        }
        const clamped = Math.max(-180, Math.min(180, dx));
        dragOffsetRef.current = clamped;
        setDragOffset(clamped);
    };

    const finishDrag = (e, shouldNavigateOnTap = true) => {
        if (!isDragging) return;

        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }

        const dx = dragOffsetRef.current;
        const wasDragged = hasDraggedRef.current;

        setIsDragging(false);
        setDragOffset(0);
        dragOffsetRef.current = 0;

        if (Math.abs(dx) >= FLIP_THRESHOLD) {
            setRotation((prev) => prev + (dx > 0 ? 180 : -180));
        } else if (!wasDragged && shouldNavigateOnTap) {
            navigate(`/produk/${product.id}`);
        }
    };

    return (
        <article className="w-full max-w-[348px] mx-auto h-[463px] bg-[#CCCCC5] rounded-tl-[20.42px] rounded-tr-[90.56px] rounded-br-[80.56px] rounded-bl-[20.42px] flex flex-col overflow-hidden transition-transform duration-300 hover:-translate-y-1">
            {/* BAGIAN ATAS PUTIH */}
            <div className="w-full h-[356px] shrink-0 bg-white pt-5 px-5 pb-3.5 rounded-tl-[20.42px] rounded-tr-[90.56px] rounded-br-[90.56px] rounded-bl-none shadow-[0_10px_100px_rgba(0,0,0,0.25)] flex flex-col">
                <span
                    className={`inline-flex items-center justify-center self-start px-5 h-[36px] shrink-0 rounded-full font-poppins text-[19px] sm:text-[21px] font-normal text-white leading-none ${isAvailable ? 'bg-[#392D2D]' : 'bg-[#8C8E8D]'
                        }`}
                >
                    {isAvailable ? 'Available' : 'Sold Out'}
                </span>

                {/* Area Foto Produk 3D Flip (Geser Kiri/Kanan) */}
                <div
                    role="button"
                    tabIndex={0}
                    aria-label={`Geser untuk balik foto ${product.name}, atau klik untuk lihat detail`}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={(e) => finishDrag(e, true)}
                    onPointerCancel={(e) => finishDrag(e, false)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') navigate(`/produk/${product.id}`);
                        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                            setRotation((prev) => prev + (e.key === 'ArrowRight' ? 180 : -180));
                        }
                    }}
                    style={{ perspective: '1000px', touchAction: 'pan-y' }}
                    className="flex-1 flex items-center justify-center p-2 overflow-hidden select-none cursor-grab active:cursor-grabbing outline-none"
                >
                    <div
                        style={{
                            transform: `rotateY(${currentRotation}deg)`,
                            transformStyle: 'preserve-3d',
                            transition: isDragging
                                ? 'none'
                                : 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                        className="relative w-[225px] h-[225px] sm:w-[235px] sm:h-[235px]"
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
                <div className="flex items-center justify-center gap-1 shrink-0 pt-0.5">
                    {[0, 1].map((idx) => (
                        <button
                            key={idx}
                            type="button"
                            onClick={() => handleDotClick(idx)}
                            aria-label={idx === 0 ? 'Tampak depan' : 'Tampak belakang'}
                            className="appearance-none p-0.5 m-0 border-0 bg-transparent leading-none flex items-center justify-center shrink-0 cursor-pointer group"
                        >
                            <svg
                                width="8"
                                height="8"
                                viewBox="0 0 8 8"
                                shapeRendering="geometricPrecision"
                                className="block shrink-0"
                                aria-hidden="true"
                            >
                                <circle
                                    cx="4"
                                    cy="4"
                                    r="4"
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

            {/* BAGIAN BAWAH (#CCCCC5) */}
            <div className="flex-1 px-5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <Link to={`/produk/${product.id}`} className="block group">
                        <h3 className="text-[20px] sm:text-[22px] font-extrabold leading-[26px] tracking-[-0.19px] text-[#090F15] truncate group-hover:underline">
                            {product.name}
                        </h3>
                        <p className="text-[15.8px] font-normal leading-[19px] text-[#090F15] mt-1">
                            {formattedPrice}
                        </p>
                    </Link>

                    <div className="flex items-center gap-[5px]">
                        {sizes.map((size) => {
                            const inStock = (variants[size] ?? 0) > 0;
                            const isSelected = selectedSize === size && inStock;

                            return (
                                <button
                                    key={size}
                                    type="button"
                                    disabled={!inStock}
                                    onClick={() => setSelectedSize(size)}
                                    title={inStock ? `Pilih ukuran ${size}` : `Ukuran ${size} habis`}
                                    className={`h-[26px] px-[10px] rounded-[20px] text-[13.4px] font-extrabold leading-[16px] tracking-[-0.1px] flex items-center justify-center shrink-0 transition-colors ${!inStock
                                        ? 'bg-white/50 text-black/30 line-through cursor-not-allowed'
                                        : isSelected
                                            ? 'bg-[#090F15] text-white cursor-pointer'
                                            : 'bg-white text-black hover:bg-neutral-100 cursor-pointer'
                                        }`}
                                >
                                    {size}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleQuickAdd}
                    disabled={!isAvailable}
                    title={user ? 'Tambah ke keranjang' : 'Masuk untuk belanja'}
                    aria-label={`Tambah ${product.name} ukuran ${selectedSize} ke keranjang`}
                    className={`w-[38px] h-[38px] rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer mr-2 ${justAdded
                        ? 'bg-[#141937] text-white scale-105'
                        : 'text-[#090F15] hover:bg-black/10 disabled:opacity-35 disabled:cursor-not-allowed'
                        }`}
                >
                    {justAdded ? (
                        <Check className="w-5 h-5" strokeWidth={2.5} />
                    ) : (
                        <ShoppingCart className="w-[26px] h-[26px]" strokeWidth={1.9} />
                    )}
                </button>
            </div>
        </article>
    );
}