import { useEffect, useRef, useState } from 'react';

export default function DraggableModal({
    isOpen,
    onClose,
    children,
    maxWidth = 'max-w-[796px]',
    panelClassName = 'p-6 sm:p-[30px]',
}) {
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);

    const modalRef = useRef(null);
    const dragStartRef = useRef({ pointerX: 0, pointerY: 0, originX: 0, originY: 0 });
    const boundsRef = useRef({ maxX: 0, maxY: 0 });
    const backdropPointerDownRef = useRef(false);

    // Reset posisi ke tengah setiap kali modal dibuka lagi
    useEffect(() => {
        if (isOpen) {
            setPosition({ x: 0, y: 0 });
            setIsDragging(false);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleDragStart = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;

        // Jangan mulai drag saat klik input, tombol, dropdown, atau link
        if (e.target.closest('button, input, textarea, select, a, label')) return;

        const el = modalRef.current;
        if (el) {
            const rect = el.getBoundingClientRect();
            // Jangan mulai drag saat user sedang menarik scrollbar
            if (e.clientX > rect.left + el.clientWidth || e.clientY > rect.top + el.clientHeight) {
                return;
            }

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

    return (
        <div
            className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4"
            onPointerDown={(e) => {
                backdropPointerDownRef.current = e.target === e.currentTarget;
            }}
            onClick={(e) => {
                if (backdropPointerDownRef.current && e.target === e.currentTarget) {
                    onClose?.();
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
                className={`relative w-full ${maxWidth} max-h-[90vh] overflow-y-auto bg-white rounded-[20px] shadow-[0_10px_50px_rgba(0,0,0,0.25)] ${panelClassName} ${isDragging ? 'cursor-grabbing select-none' : ''
                    }`}
            >
                {/* Indikator Handle Geser Minimalis di Atas */}
                <div
                    style={{ touchAction: 'none' }}
                    title="Tahan dan geser untuk memindahkan jendela"
                    className="w-full flex justify-center pb-3 -mt-2 cursor-grab active:cursor-grabbing select-none"
                >
                    <span className="w-10 h-1 rounded-full bg-[#D9D9D9]" />
                </div>

                {children}
            </div>
        </div>
    );
}