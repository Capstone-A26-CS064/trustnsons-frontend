import { useEffect, useRef, useState } from 'react';
import { X, Sparkles, AlertCircle } from 'lucide-react';

export default function AiSizeAdvisorModal({ isOpen, onClose, onRecommend }) {
    const [height, setHeight] = useState('');
    const [weight, setWeight] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [recommendedSize, setRecommendedSize] = useState('');

    // State & ref untuk fitur geser jendela (drag)
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);

    const modalRef = useRef(null);
    const dragStartRef = useRef({ pointerX: 0, pointerY: 0, originX: 0, originY: 0 });
    const boundsRef = useRef({ maxX: 0, maxY: 0 });
    const backdropPointerDownRef = useRef(false);

    // Reset posisi ke tengah setiap kali modal dibuka kembali
    useEffect(() => {
        if (isOpen) {
            setPosition({ x: 0, y: 0 });
            setIsDragging(false);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleDragStart = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        // Jangan mulai drag kalau user klik input, tombol, atau label
        if (e.target.closest('button, input, textarea, select, a, label')) return;

        const rect = modalRef.current?.getBoundingClientRect();
        if (rect) {
            boundsRef.current = {
                maxX: Math.max(0, (window.innerWidth - rect.width) / 2 - 12),
                maxY: Math.max(0, (window.innerHeight - rect.height) / 2 - 12),
            };
        }

        dragStartRef.current = {
            pointerX: e.clientX,
            pointerY: e.clientY,
            originX: position.x,
            originY: position.y,
        };

        setIsDragging(true);
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handleDragMove = (e) => {
        if (!isDragging) return;
        const dx = e.clientX - dragStartRef.current.pointerX;
        const dy = e.clientY - dragStartRef.current.pointerY;

        const { maxX, maxY } = boundsRef.current;
        const nextX = Math.max(-maxX, Math.min(maxX, dragStartRef.current.originX + dx));
        const nextY = Math.max(-maxY, Math.min(maxY, dragStartRef.current.originY + dy));

        setPosition({ x: nextX, y: nextY });
    };

    const handleDragEnd = (e) => {
        if (!isDragging) return;
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
        setIsDragging(false);
    };

    const handlePredict = (e) => {
        e.preventDefault();
        setError('');
        setRecommendedSize('');

        const h = Number(height);
        const w = Number(weight);

        if (!height || !weight || Number.isNaN(h) || Number.isNaN(w)) {
            setError('Masukkan tinggi dan berat badan terlebih dahulu.');
            return;
        }
        if (h < 130 || h > 220 || w < 30 || w > 160) {
            setError('Masukkan rentang wajar (tinggi 130–220 cm, berat 30–160 kg).');
            return;
        }

        setLoading(true);
        setTimeout(() => {
            const score = (h - 150) * 0.55 + (w - 45) * 0.7;
            let size = 'M';
            if (score < 16) size = 'S';
            else if (score < 32) size = 'M';
            else if (score < 48) size = 'L';
            else size = 'XL';

            setRecommendedSize(size);
            if (onRecommend) onRecommend(size);
            setLoading(false);
        }, 450);
    };

    const handleClose = () => {
        setError('');
        onClose();
    };

    return (
        <div
            className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4"
            onPointerDown={(e) => {
                backdropPointerDownRef.current = e.target === e.currentTarget;
            }}
            onClick={(e) => {
                if (backdropPointerDownRef.current && e.target === e.currentTarget) {
                    handleClose();
                }
                backdropPointerDownRef.current = false;
            }}
        >
            <div
                ref={modalRef}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={handleDragStart}
                onPointerMove={handleDragMove}
                onPointerUp={handleDragEnd}
                onPointerCancel={handleDragEnd}
                style={{
                    transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
                }}
                className={`w-full max-w-[518px] bg-white rounded-[20px] shadow-[0_20px_50px_#8C8E8D] p-5 sm:p-6 relative ${isDragging ? 'cursor-grabbing select-none' : ''
                    }`}
            >
                {/* Indikator Handle Geser Minimalis */}
                <div
                    style={{ touchAction: 'none' }}
                    title="Tahan dan geser untuk memindahkan jendela"
                    className="w-full flex justify-center pb-2 -mt-1 cursor-grab active:cursor-grabbing select-none"
                >
                    <span className="w-10 h-1 rounded-full bg-[#D9D9D9]" />
                </div>

                {/* Tombol Close */}
                <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Tutup"
                    className="absolute top-4 right-5 text-[#8C8E8D] hover:text-black transition-colors cursor-pointer"
                >
                    <X className="w-4 h-4" />
                </button>

                {/* Header: Area Utama untuk Geser Jendela */}
                <div
                    style={{ touchAction: 'none' }}
                    className="flex items-start gap-3 pr-5 cursor-grab active:cursor-grabbing select-none"
                >
                    <div className="w-14 h-14 sm:w-[66px] sm:h-[66px] rounded-2xl bg-[#151B3B]/5 flex items-center justify-center shrink-0">
                        <Sparkles className="w-9 h-9 text-[#151B3B]" strokeWidth={1.7} />
                    </div>
                    <div>
                        <h2 className="font-poppins text-2xl sm:text-[34px] font-bold text-black leading-tight">
                            AI Size Advisor
                        </h2>
                        <p className="font-poppins text-xs sm:text-[15px] text-black leading-snug mt-0.5">
                            Temukan ukuran paling pas berdasarkan tinggi &amp; berat badan Anda.
                        </p>
                    </div>
                </div>

                {/* Garis Pemisah Hitam */}
                <hr className="border-t border-black my-4" />

                {/* Form Tinggi & Berat Badan */}
                <form onSubmit={handlePredict} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-poppins block text-xs sm:text-[14px] font-medium text-black mb-2">
                                Tinggi Badan (cm)
                            </label>
                            <input
                                type="number"
                                value={height}
                                onChange={(e) => setHeight(e.target.value)}
                                placeholder="Contoh: 172"
                                className="w-full h-[38px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black focus:outline-none focus:border-[#151B3B]"
                            />
                        </div>

                        <div>
                            <label className="font-poppins block text-xs sm:text-[14px] font-medium text-black mb-2">
                                Berat Badan (kg)
                            </label>
                            <input
                                type="number"
                                value={weight}
                                onChange={(e) => setWeight(e.target.value)}
                                placeholder="Contoh: 65"
                                className="w-full h-[38px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black focus:outline-none focus:border-[#151B3B]"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 px-3 py-2 rounded-[10px]">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Tombol Cek Rekomendasi (#718495) */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="font-poppins w-full h-[38px] rounded-[20px] bg-[#718495] text-white text-[14px] font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
                    >
                        <span>{loading ? 'Menganalisis...' : 'Cek Rekomendasi'}</span>
                        <Sparkles className="w-4 h-4" />
                    </button>
                </form>

                {/* Hasil Rekomendasi */}
                {recommendedSize && (
                    <div className="mt-5">
                        <hr className="border-t border-[#8C8E8D] mb-4" />

                        <div className="w-full h-[75px] rounded-[20px] bg-[#E1E1D9] flex items-center justify-center gap-5 px-5">
                            <span className="font-poppins text-sm font-light text-black">
                                Rekomendasi Ukuran Anda:
                            </span>
                            <span className="font-poppins text-[36px] font-bold text-[#718495] leading-none">
                                {recommendedSize}
                            </span>
                        </div>

                        <p className="font-mono italic text-[10.5px] text-[#B3B3B3] text-center mt-3">
                            *Data tinggi &amp; berat badan hanya diproses sementara dan tidak disimpan.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}