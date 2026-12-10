import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

const FLIP_THRESHOLD = 35;

export default function CatalogProductCard({ product }) {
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
        <article className="w-full max-w-[348px] mx-auto h-[475px] bg-white rounded-[20px] shadow-[0_4px_40px_rgba(0,0,0,0.18)] flex flex-col overflow-hidden transition-transform duration-300 hover:-translate-y-1">
            {/* BAGIAN ATAS ABU-ABU (#D7D7D7) */}
            <div className="w-full h-[344px] shrink-0 bg-[#D7D7D7] p-5 rounded-tl-[20px] rounded-tr-[20px] rounded-br-[90.56px] rounded-bl-none flex flex-col">
                <div className="flex items-center justify-between gap-2 shrink-0">
                    <span
                        className={`inline-flex items-center justify-center px-5 h-[36px] rounded-full font-poppins text-[19px] sm:text-[21px] font-normal text-white leading-none ${isAvailable ? 'bg-[#392D2D]' : 'bg-[#8C8E8D]'
                            }`}
                    >
                        {isAvailable ? 'Available' : 'Sold Out'}
                    </span>

                    <button
                        type="button"
                        onClick={handleQuickAdd}
                        disabled={!isAvailable}
                        title={user ? 'Tambah ke keranjang' : 'Masuk untuk belanja'}
                        aria-label={`Tambah ${product.name} ukuran ${selectedSize} ke keranjang`}
                        className={`w-[34px] h-[34px] rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${justAdded
                                ? 'bg-[#141937] text-white scale-105'
                                : 'bg-white text-[#090F15] hover:bg-neutral-100 disabled:opacity-45 disabled:cursor-not-allowed'
                            }`}
                    >
                        {justAdded ? (
                            <Check className="w-4 h-4" strokeWidth={2.5} />
                        ) : (
                            <ShoppingCart className="w-[18px] h-[18px]" strokeWidth={2} />
                        )}
                    </button>
                </div>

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
                        className="relative w-[235px] h-[235px] sm:w-[250px] sm:h-[250px]"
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
                                className="w-full h-full object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.25)] pointer-events-none"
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
                                className="w-full h-full object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.25)] pointer-events-none"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* BAGIAN BAWAH PUTIH */}
            <div className="flex-1 px-5 pt-2 pb-3.5 flex flex-col items-center justify-center text-center gap-1.5">
                {/* 2 Titik Indikator Bulat Sempurna (SVG Vector) */}
                <div className="flex items-center justify-center gap-1 shrink-0">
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

                <Link to={`/produk/${product.id}`} className="w-full block group shrink-0">
                    <h3 className="text-[20px] sm:text-[21px] font-extrabold leading-[24px] tracking-[-0.19px] text-[#090F15] truncate group-hover:underline">
                        {product.name}
                    </h3>
                    <p className="text-[15.5px] font-normal leading-[19px] text-[#090F15] mt-0.5">
                        {formattedPrice}
                    </p>
                </Link>

                {/* Pil Ukuran Dinamis */}
                <div className="flex items-center justify-center gap-[5px] mt-0.5 shrink-0">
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
                                        ? 'bg-[#E1E1D9]/45 text-black/30 line-through cursor-not-allowed'
                                        : isSelected
                                            ? 'bg-[#141937] text-white cursor-pointer'
                                            : 'bg-[#E1E1D9] text-black hover:bg-[#d2d2c8] cursor-pointer'
                                    }`}
                            >
                                {size}
                            </button>
                        );
                    })}
                </div>
            </div>
        </article>
    );
}