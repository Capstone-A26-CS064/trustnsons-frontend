import { useEffect, useRef, useState } from 'react';
import { X, Sparkles, AlertCircle } from 'lucide-react';
import { aiApi, getErrorMessage } from '../../utils/api';

export default function AiSizeAdvisorModal({ isOpen, onClose, onRecommend }) {
    const [chestWidth, setChestWidth] = useState('');
    const [shirtLength, setShirtLength] = useState('');
    const [height, setHeight] = useState('');
    const [weight, setWeight] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);

    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);

    const modalRef = useRef(null);
    const dragStartRef = useRef({ pointerX: 0, pointerY: 0, originX: 0, originY: 0 });
    const boundsRef = useRef({ maxX: 0, maxY: 0 });
    const backdropPointerDownRef = useRef(false);

    useEffect(() => {
        if (isOpen) {
            setPosition({ x: 0, y: 0 });
            setIsDragging(false);
            setError('');
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleDragStart = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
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

    const handlePredict = async (e) => {
        e.preventDefault();
        setError('');
        setResult(null);

        const ld = Number(chestWidth);
        const pb = Number(shirtLength);

        if (!chestWidth || !shirtLength || Number.isNaN(ld) || Number.isNaN(pb)) {
            setError('Masukkan lebar dada dan panjang baju terlebih dahulu.');
            return;
        }
        if (ld < 35 || ld > 75 || pb < 50 || pb > 90) {
            setError('Masukkan rentang wajar (lebar dada 35–75 cm, panjang baju 50–90 cm).');
            return;
        }

        const payload = {
            lebar_dada_cm: ld,
            panjang_baju_cm: pb,
            fit_preference: 'regular',
        };

        if (height !== '') {
            const h = Number(height);
            if (Number.isNaN(h) || h < 140 || h > 210) {
                setError('Tinggi badan harus berada di rentang 140–210 cm.');
                return;
            }
            payload.tinggi_cm = h;
        }

        if (weight !== '') {
            const w = Number(weight);
            if (Number.isNaN(w) || w < 35 || w > 150) {
                setError('Berat badan harus berada di rentang 35–150 kg.');
                return;
            }
            payload.berat_kg = w;
        }

        setLoading(true);
        try {
            const res = await aiApi.recommendSize(payload);
            const data = res?.data?.data?.ai_result ?? res?.data?.data ?? res?.data;
            setResult(data);

            const pickedSize =
                data?.ukuran_utama ||
                (Array.isArray(data?.rentang_ukuran) ? data.rentang_ukuran.join(' / ') : '');
            if (pickedSize && onRecommend) {
                onRecommend(pickedSize);
            }
        } catch (err) {
            setError(getErrorMessage ? getErrorMessage(err) : 'Gagal mengambil rekomendasi ukuran.');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setError('');
        onClose();
    };

    const isUnavailable = Boolean(
        result && (result.tersedia === false || result.mode === 'tidak_tersedia')
    );

    const displaySize = result
        ? result.mode === 'dua_ukuran' && Array.isArray(result.rentang_ukuran) && result.rentang_ukuran.length > 0
            ? result.rentang_ukuran.join(' / ')
            : result.ukuran_utama || '-'
        : '';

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
                className={`w-full max-w-[518px] max-h-[90vh] overflow-y-auto bg-white rounded-[20px] shadow-[0_20px_50px_#8C8E8D] p-5 sm:p-6 relative ${isDragging ? 'cursor-grabbing select-none' : ''
                    }`}
            >
                <div
                    style={{ touchAction: 'none' }}
                    title="Tahan dan geser untuk memindahkan jendela"
                    className="w-full flex justify-center pb-2 -mt-1 cursor-grab active:cursor-grabbing select-none"
                >
                    <span className="w-10 h-1 rounded-full bg-[#D9D9D9]" />
                </div>

                <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Tutup"
                    className="absolute top-4 right-5 text-[#8C8E8D] hover:text-black transition-colors cursor-pointer"
                >
                    <X className="w-4 h-4" />
                </button>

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
                            Temukan ukuran paling pas berdasarkan lebar dada &amp; panjang baju Anda.
                        </p>
                    </div>
                </div>

                <hr className="border-t border-black my-4" />

                <form onSubmit={handlePredict} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-poppins block text-xs sm:text-[14px] font-medium text-black mb-2">
                                Lebar Dada (cm)
                            </label>
                            <input
                                type="number"
                                step="any"
                                value={chestWidth}
                                onChange={(e) => setChestWidth(e.target.value)}
                                placeholder="Contoh: 55"
                                className="w-full h-[38px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black focus:outline-none focus:border-[#151B3B]"
                            />
                        </div>

                        <div>
                            <label className="font-poppins block text-xs sm:text-[14px] font-medium text-black mb-2">
                                Panjang Baju (cm)
                            </label>
                            <input
                                type="number"
                                step="any"
                                value={shirtLength}
                                onChange={(e) => setShirtLength(e.target.value)}
                                placeholder="Contoh: 67"
                                className="w-full h-[38px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black focus:outline-none focus:border-[#151B3B]"
                            />
                        </div>

                        <div>
                            <label className="font-poppins block text-xs sm:text-[14px] font-medium text-black mb-2">
                                Tinggi Badan (cm) <span className="font-normal text-[#8C8E8D]">(opsional)</span>
                            </label>
                            <input
                                type="number"
                                step="any"
                                value={height}
                                onChange={(e) => setHeight(e.target.value)}
                                placeholder="Contoh: 170"
                                className="w-full h-[38px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black focus:outline-none focus:border-[#151B3B]"
                            />
                        </div>

                        <div>
                            <label className="font-poppins block text-xs sm:text-[14px] font-medium text-black mb-2">
                                Berat Badan (kg) <span className="font-normal text-[#8C8E8D]">(opsional)</span>
                            </label>
                            <input
                                type="number"
                                step="any"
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

                    <button
                        type="submit"
                        disabled={loading}
                        className="font-poppins w-full h-[38px] rounded-[20px] bg-[#718495] text-white text-[14px] font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        <span>{loading ? 'Menganalisis...' : 'Cek Rekomendasi'}</span>
                        <Sparkles className="w-4 h-4" />
                    </button>
                </form>

                {result && (
                    <div className="mt-5">
                        <hr className="border-t border-[#8C8E8D] mb-4" />

                        {isUnavailable ? (
                            <div className="w-full rounded-[20px] bg-[#E1E1D9] p-4 text-center">
                                <p className="font-poppins text-sm font-medium text-black">
                                    {result.pesan || 'Ukuran di luar rentang yang tersedia.'}
                                </p>
                            </div>
                        ) : (
                            <div className="w-full min-h-[75px] rounded-[20px] bg-[#E1E1D9] flex flex-wrap items-center justify-center gap-3 sm:gap-5 px-4 sm:px-5 py-3">
                                <span className="font-poppins text-sm font-light text-black">
                                    Rekomendasi Ukuran Anda:
                                </span>
                                <span className="font-poppins text-[36px] font-bold text-[#718495] leading-none">
                                    {displaySize}
                                </span>
                            </div>
                        )}

                        {!isUnavailable && result.pesan && (
                            <p className="font-poppins text-xs font-medium text-[#151B3B] text-center mt-2">
                                {result.pesan}
                            </p>
                        )}

                        {result.catatan && result.catatan !== result.pesan && (
                            <p className="font-poppins text-xs text-[#555] text-center mt-1.5">
                                {result.catatan}
                            </p>
                        )}

                        <p className="font-mono italic text-[10.5px] text-[#B3B3B3] text-center mt-3">
                            *Data ukuran hanya digunakan untuk rekomendasi AI dan tidak dikaitkan dengan identitas pribadi Anda.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}