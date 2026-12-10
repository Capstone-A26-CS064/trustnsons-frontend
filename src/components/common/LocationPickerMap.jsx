import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';

export default function LocationPickerMap({
    lat,
    lng,
    onChange,
    zoom = 15,
    className = 'w-full h-[220px]',
}) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const onChangeRef = useRef(onChange);
    const isInternalMoveRef = useRef(false);

    const [isMoving, setIsMoving] = useState(false);

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    // Inisialisasi peta Leaflet sekali saat komponen muncul
    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
            center: [lat, lng],
            zoom,
            zoomControl: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap',
        }).addTo(map);

        map.attributionControl.setPrefix(false);

        map.on('movestart', () => setIsMoving(true));

        map.on('moveend', () => {
            setIsMoving(false);
            const center = map.getCenter();
            isInternalMoveRef.current = true;
            onChangeRef.current?.({
                lat: Number(center.lat.toFixed(6)),
                lng: Number(center.lng.toFixed(6)),
            });
        });

        // Klik titik mana saja di peta -> langsung geser mulus ke titik tersebut
        map.on('click', (e) => {
            map.panTo(e.latlng, { animate: true });
        });

        mapRef.current = map;

        return () => {
            map.remove();
            mapRef.current = null;
        };
    }, []);

    // Pindahkan peta saat koordinat berubah dari luar (dropdown wilayah / tombol GPS)
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        if (isInternalMoveRef.current) {
            isInternalMoveRef.current = false;
            return;
        }

        const current = map.getCenter();
        const movedEnough = Math.abs(current.lat - lat) + Math.abs(current.lng - lng) > 0.0001;
        if (movedEnough) {
            map.setView([lat, lng], Math.max(map.getZoom(), 15), { animate: true });
        }
    }, [lat, lng]);

    return (
        <div
            className={`isolate relative z-0 rounded-[20px] border border-[#8C8E8D] overflow-hidden bg-[#F5F5F4] ${className}`}
        >
            {/* Kanvas Peta Leaflet */}
            <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

            {/* Pin Tengah (Ala Gojek/Shopee) */}
            <div className="pointer-events-none absolute inset-0 z-[500] flex items-center justify-center">
                <div className="relative -translate-y-4 flex flex-col items-center">
                    <div
                        className={`relative transition-transform duration-150 ${isMoving ? '-translate-y-2 scale-110' : 'translate-y-0 scale-100'
                            }`}
                    >
                        <MapPin
                            className="w-9 h-9 text-[#141937] fill-[#141937] drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)]"
                            strokeWidth={1.8}
                        />
                        <span className="absolute top-[10px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white" />
                    </div>
                    <span
                        className={`mt-0.5 rounded-full bg-black/35 blur-[1px] transition-all duration-150 ${isMoving ? 'w-3 h-1 opacity-40' : 'w-2.5 h-1 opacity-75'
                            }`}
                    />
                </div>
            </div>

            {/* Petunjuk Singkat di Bawah Peta */}
            <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 z-[500] px-3 py-1 rounded-full bg-white/95 shadow text-[11px] font-medium text-[#090F15] whitespace-nowrap">
                {isMoving ? 'Lepaskan untuk mengunci titik...' : 'Geser atau klik peta untuk ubah titik'}
            </div>
        </div>
    );
}