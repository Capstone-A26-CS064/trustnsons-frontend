import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronDown, LocateFixed, MapPin } from 'lucide-react';
import LocationPickerMap from '../../components/common/LocationPickerMap';
import { useCart } from '../../context/CartContext';
import { useOrders } from '../../context/OrderContext';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../utils/api';
import { inferColorFromName } from '../../utils/productApi';
import { formatRupiah } from '../../utils/helpers';

const REGION_DATA = {
    'Kalimantan Timur': {
        'Kota Samarinda': ['Samarinda Ulu', 'Samarinda Ilir', 'Sungai Kunjang', 'Samarinda Utara'],
        'Kota Balikpapan': ['Balikpapan Selatan', 'Balikpapan Kota', 'Balikpapan Utara'],
        'Kutai Kartanegara': ['Tenggarong', 'Loa Janan', 'Samboja'],
    },
    'DKI Jakarta': {
        'Jakarta Selatan': ['Kebayoran Baru', 'Tebet', 'Setiabudi', 'Cilandak'],
        'Jakarta Pusat': ['Menteng', 'Tanah Abang', 'Gambir'],
        'Jakarta Barat': ['Grogol Petamburan', 'Kebon Jeruk', 'Palmerah'],
    },
    'Jawa Barat': {
        'Kota Bandung': ['Coblong', 'Bandung Wetan', 'Sukajadi', 'Cidadap'],
        'Kota Bekasi': ['Bekasi Selatan', 'Bekasi Barat', 'Pondok Gede'],
        'Kota Depok': ['Beji', 'Margonda', 'Cinere'],
    },
    'Jawa Timur': {
        'Kota Surabaya': ['Gubeng', 'Tegalsari', 'Wonokromo', 'Rungkut'],
        'Kota Malang': ['Klojen', 'Lowokwaru', 'Blimbing'],
    },
};

const REGION_COORDS = {
    'Samarinda Ulu': { lat: -0.4892, lng: 117.1365 },
    'Samarinda Ilir': { lat: -0.5054, lng: 117.1636 },
    'Sungai Kunjang': { lat: -0.5178, lng: 117.1105 },
    'Samarinda Utara': { lat: -0.4486, lng: 117.1774 },
    'Balikpapan Selatan': { lat: -1.2588, lng: 116.8794 },
    'Balikpapan Kota': { lat: -1.2708, lng: 116.8312 },
    'Balikpapan Utara': { lat: -1.2192, lng: 116.8543 },
    Tenggarong: { lat: -0.4151, lng: 116.9896 },
    'Loa Janan': { lat: -0.5947, lng: 117.0794 },
    Samboja: { lat: -0.9998, lng: 117.1202 },
    'Kebayoran Baru': { lat: -6.2442, lng: 106.7977 },
    Tebet: { lat: -6.2297, lng: 106.8529 },
    Setiabudi: { lat: -6.2151, lng: 106.8304 },
    Cilandak: { lat: -6.2923, lng: 106.7966 },
    Menteng: { lat: -6.1951, lng: 106.8358 },
    'Tanah Abang': { lat: -6.2012, lng: 106.8141 },
    Gambir: { lat: -6.1702, lng: 106.8245 },
    'Grogol Petamburan': { lat: -6.1656, lng: 106.7885 },
    'Kebon Jeruk': { lat: -6.1914, lng: 106.7689 },
    Palmerah: { lat: -6.1952, lng: 106.7984 },
    Coblong: { lat: -6.8899, lng: 107.6143 },
    'Bandung Wetan': { lat: -6.9068, lng: 107.6177 },
    Sukajadi: { lat: -6.8906, lng: 107.5946 },
    Cidadap: { lat: -6.8673, lng: 107.6033 },
    'Bekasi Selatan': { lat: -6.2588, lng: 106.9895 },
    'Bekasi Barat': { lat: -6.2354, lng: 106.9665 },
    'Pondok Gede': { lat: -6.2775, lng: 106.9242 },
    Beji: { lat: -6.3738, lng: 106.8172 },
    Margonda: { lat: -6.3728, lng: 106.8325 },
    Cinere: { lat: -6.3367, lng: 106.7825 },
    Gubeng: { lat: -7.2747, lng: 112.7556 },
    Tegalsari: { lat: -7.2709, lng: 112.7377 },
    Wonokromo: { lat: -7.3005, lng: 112.7374 },
    Rungkut: { lat: -7.3228, lng: 112.7905 },
    Klojen: { lat: -7.9778, lng: 112.6341 },
    Lowokwaru: { lat: -7.9438, lng: 112.6163 },
    Blimbing: { lat: -7.9476, lng: 112.6484 },
};

const DEFAULT_COORDS = { lat: -0.4892, lng: 117.1365 };
const PAYMENT_METHODS = ['QRIS', 'E-Wallet', 'Transfer Bank'];
const COLOR_CHOICES = ['Hitam', 'Putih', 'Navy', 'Abu-abu', 'Cream'];

function WhatsAppIcon({ className = 'w-6 h-6' }) {
    return (
        <svg viewBox="0 0 32 32" fill="currentColor" className={className} aria-hidden="true">
            <path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.26.59 4.46 1.71 6.4L3.1 29l6.78-1.78a12.75 12.75 0 0 0 6.12 1.56h.01c7.06 0 12.8-5.74 12.8-12.8 0-3.42-1.33-6.64-3.75-9.05A12.7 12.7 0 0 0 16.004 3.2zm0 23.42h-.01a10.6 10.6 0 0 1-5.41-1.48l-.39-.23-4.02 1.05 1.07-3.92-.25-.4a10.56 10.56 0 0 1-1.63-5.64c0-5.86 4.77-10.63 10.64-10.63 2.84 0 5.51 1.11 7.52 3.12a10.56 10.56 0 0 1 3.11 7.51c0 5.86-4.77 10.62-10.63 10.62zm5.83-7.96c-.32-.16-1.89-.93-2.18-1.04-.29-.11-.5-.16-.72.16-.21.32-.82 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66s1.15 3.09 1.31 3.3c.16.21 2.26 3.45 5.48 4.84.77.33 1.36.53 1.83.68.77.24 1.47.21 2.02.13.62-.09 1.89-.77 2.16-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37z" />
        </svg>
    );
}

export default function CheckoutPage() {
    const { cart, totalItems, subtotal, clearCart } = useCart();
    const { allProducts, createOrder } = useOrders();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: user?.name || '',
        phone: user?.phone || '',
        province: 'Kalimantan Timur',
        city: 'Kota Samarinda',
        district: 'Samarinda Ulu',
        postalCode: '',
        address: '',
        lat: DEFAULT_COORDS.lat,
        lng: DEFAULT_COORDS.lng,
        paymentMethod: 'QRIS',
        notes: '',
    });

    const [error, setError] = useState('');
    const [gpsStatus, setGpsStatus] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [colorOverrides, setColorOverrides] = useState({});

    const resolveItemColor = (item) => {
        const key = `${item.id}-${item.size}`;
        if (colorOverrides[key]) return colorOverrides[key];
        const matchedProd = allProducts.find((p) => String(p.id) === String(item.id));
        return (
            inferColorFromName(item.name, item.color) ||
            inferColorFromName(matchedProd?.name, matchedProd?.color) ||
            ''
        );
    };

    if (cart.length === 0) {
        return (
            <div className="bg-white min-h-[calc(100vh-160px)] pt-40 pb-24 px-4 text-center">
                <h1 className="font-poppins text-2xl font-bold text-[#090F15]">
                    Keranjang masih kosong
                </h1>
                <p className="text-sm text-[#8C8E8D] mt-2">
                    Tambahkan produk terlebih dahulu sebelum mengisi formulir pemesanan.
                </p>
                <Link
                    to="/katalog"
                    className="mt-6 inline-block px-6 py-2.5 rounded-full bg-[#141937] text-white text-sm font-medium"
                >
                    Lihat Katalog
                </Link>
            </div>
        );
    }

    const provinces = Object.keys(REGION_DATA);
    const cities = Object.keys(REGION_DATA[form.province] || {});
    const districts = REGION_DATA[form.province]?.[form.city] || [];

    const handleProvinceChange = (prov) => {
        const nextCities = Object.keys(REGION_DATA[prov] || {});
        const firstCity = nextCities[0] || '';
        const firstDistrict = REGION_DATA[prov]?.[firstCity]?.[0] || '';
        const nextCoords = REGION_COORDS[firstDistrict] || DEFAULT_COORDS;

        setForm((prev) => ({
            ...prev,
            province: prov,
            city: firstCity,
            district: firstDistrict,
            lat: nextCoords.lat,
            lng: nextCoords.lng,
        }));
    };

    const handleCityChange = (city) => {
        const firstDistrict = REGION_DATA[form.province]?.[city]?.[0] || '';
        const nextCoords = REGION_COORDS[firstDistrict] || DEFAULT_COORDS;

        setForm((prev) => ({
            ...prev,
            city,
            district: firstDistrict,
            lat: nextCoords.lat,
            lng: nextCoords.lng,
        }));
    };

    const handleDistrictChange = (district) => {
        const nextCoords = REGION_COORDS[district] || { lat: form.lat, lng: form.lng };
        setForm((prev) => ({
            ...prev,
            district,
            lat: nextCoords.lat,
            lng: nextCoords.lng,
        }));
    };

    const handleUseCurrentLocation = () => {
        if (!navigator.geolocation) {
            setGpsStatus('Browser tidak mendukung GPS.');
            return;
        }

        setGpsStatus('Mencari lokasi...');
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setForm((prev) => ({
                    ...prev,
                    lat: Number(pos.coords.latitude.toFixed(6)),
                    lng: Number(pos.coords.longitude.toFixed(6)),
                }));
                setGpsStatus('Lokasi ditemukan!');
                setTimeout(() => setGpsStatus(''), 2500);
            },
            () => {
                setGpsStatus('Izin lokasi ditolak. Geser peta secara manual ya.');
                setTimeout(() => setGpsStatus(''), 3500);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');

        if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
            setError('Mohon lengkapi Nama Lengkap, Nomor WhatsApp, dan Alamat Lengkap.');
            return;
        }

        const missingColorItem = cart.find((item) => {
            const c = resolveItemColor(item).trim();
            return !c || c.toLowerCase() === 'unknown';
        });
        if (missingColorItem) {
            setError(`Mohon pilih warna untuk produk "${missingColorItem.name}" sebelum memesan.`);
            return;
        }

        const mapsUrl = `https://maps.google.com/?q=${form.lat},${form.lng}`;
        const fullAddress = `${form.address.trim()}, Kec. ${form.district}, ${form.city}, ${form.province}${form.postalCode ? ` ${form.postalCode}` : ''
            }`;

        setSubmitting(true);
        let newOrder;
        try {
            newOrder = await createOrder({
                userId: user?.id,
                customer: {
                    name: form.name.trim(),
                    phone: form.phone.trim(),
                    province: form.province,
                    city: form.city,
                    district: form.district,
                    postalCode: form.postalCode.trim(),
                    address: fullAddress,
                    mapsUrl,
                    notes: form.notes.trim(),
                },
                paymentMethod: form.paymentMethod,
                items: cart.map((item) => ({
                    id: item.id,
                    variantId: item.variantId,
                    name: item.name,
                    batchName: item.batchName,
                    color: resolveItemColor(item).trim(),
                    image: item.image,
                    size: item.size,
                    qty: item.qty,
                    price: item.price,
                })),
            });
        } catch (err) {
            setError(err?.response ? getErrorMessage(err) : err?.message || getErrorMessage(err));
            setSubmitting(false);
            return;
        } finally {
            setSubmitting(false);
        }

        const adminWa = import.meta.env.VITE_ADMIN_WA || '6281234567890';
        const itemLines = cart
            .map(
                (item) =>
                    `• ${item.name} (${resolveItemColor(item)}, Size ${item.size}) x${item.qty} = ${formatRupiah(
                        item.price * item.qty
                    )}`
            )
            .join('\n');

        const waText = `Halo Admin Trust & Sons!
Saya ingin konfirmasi pesanan *${newOrder.id}*:

*Daftar Pesanan:*
${itemLines}

Subtotal: *${formatRupiah(subtotal)}* (belum termasuk ongkir)
Metode Pembayaran: ${form.paymentMethod}

*Data Penerima:*
Nama: ${form.name.trim()}
WhatsApp: ${form.phone.trim()}
Alamat: ${fullAddress}
Lokasi Maps: ${mapsUrl}${form.notes.trim() ? `\nCatatan: ${form.notes.trim()}` : ''}

Mohon info total ongkos kirim dan instruksi pembayarannya ya Kak. Terima kasih!`;

        window.open(
            `https://wa.me/${adminWa}?text=${encodeURIComponent(waText)}`,
            '_blank',
            'noopener,noreferrer'
        );

        clearCart();
        navigate(`/pesanan-saya/${String(newOrder.id).replace(/^#/, '')}`);
    };

    return (
        <div className="bg-white min-h-screen pt-32 pb-24 px-4 sm:px-6">
            <div className="max-w-[1200px] mx-auto">
                {/* Back Link */}
                <Link
                    to="/keranjang"
                    className="inline-flex items-center gap-1.5 text-[15px] text-[#8C8E8D] hover:text-black transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Keranjang</span>
                </Link>

                {/* Judul */}
                <h1 className="mt-4 text-3xl sm:text-[39px] font-bold text-black">
                    Formulir Pemesanan
                </h1>

                <form
                    onSubmit={handleSubmit}
                    className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-9 items-start"
                >
                    {/* KIRI: Form Data Penerima & Pengiriman */}
                    <div className="lg:col-span-7 rounded-[12px] border border-black/75 p-5 sm:p-6 space-y-4">
                        <h2 className="font-poppins text-xl font-bold text-black">
                            Data Penerima &amp; Pengiriman
                        </h2>

                        {error && (
                            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
                                {error}
                            </div>
                        )}

                        {/* Nama Lengkap */}
                        <div>
                            <label className="font-poppins block text-[14px] font-semibold text-black mb-2">
                                Nama Lengkap*
                            </label>
                            <input
                                type="text"
                                required
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                placeholder="Masukkan nama lengkap penerima"
                                className="font-poppins w-full h-[39px] rounded-full border border-[#8C8E8D] px-5 text-sm text-black placeholder:text-black/50 placeholder:font-light focus:outline-none focus:border-[#141937]"
                            />
                        </div>

                        {/* Nomor WhatsApp */}
                        <div>
                            <label className="font-poppins block text-[14px] font-semibold text-black mb-2">
                                Nomor WhatsApp*
                            </label>
                            <input
                                type="tel"
                                required
                                value={form.phone}
                                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                placeholder="Contoh: 081234567890"
                                className="font-poppins w-full h-[39px] rounded-full border border-[#8C8E8D] px-5 text-sm text-black placeholder:text-black/50 placeholder:font-light focus:outline-none focus:border-[#141937]"
                            />
                        </div>

                        {/* Provinsi & Kota/Kabupaten */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <label className="font-poppins block text-[14px] font-semibold text-black mb-2">
                                    Provinsi*
                                </label>
                                <div className="relative">
                                    <select
                                        value={form.province}
                                        onChange={(e) => handleProvinceChange(e.target.value)}
                                        className="font-poppins w-full h-[38px] appearance-none rounded-full border border-[#8C8E8D] bg-white pl-4 pr-10 text-sm text-black focus:outline-none focus:border-[#141937]"
                                    >
                                        {provinces.map((prov) => (
                                            <option key={prov} value={prov}>
                                                {prov}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown className="w-4 h-4 text-[#8C8E8D] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                                </div>
                            </div>

                            <div>
                                <label className="font-poppins block text-[14px] font-semibold text-black mb-2">
                                    Kota/Kabupaten*
                                </label>
                                <div className="relative">
                                    <select
                                        value={form.city}
                                        onChange={(e) => handleCityChange(e.target.value)}
                                        className="font-poppins w-full h-[38px] appearance-none rounded-full border border-[#8C8E8D] bg-white pl-4 pr-10 text-sm text-black focus:outline-none focus:border-[#141937]"
                                    >
                                        {cities.map((city) => (
                                            <option key={city} value={city}>
                                                {city}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown className="w-4 h-4 text-[#8C8E8D] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                                </div>
                            </div>
                        </div>

                        {/* Kecamatan & Kode Pos */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <label className="font-poppins block text-[14px] font-semibold text-black mb-2">
                                    Kecamatan*
                                </label>
                                <div className="relative">
                                    <select
                                        value={form.district}
                                        onChange={(e) => handleDistrictChange(e.target.value)}
                                        className="font-poppins w-full h-[38px] appearance-none rounded-full border border-[#8C8E8D] bg-white pl-4 pr-10 text-sm text-black focus:outline-none focus:border-[#141937]"
                                    >
                                        {districts.map((dist) => (
                                            <option key={dist} value={dist}>
                                                {dist}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown className="w-4 h-4 text-[#8C8E8D] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                                </div>
                            </div>

                            <div>
                                <label className="font-poppins block text-[14px] font-semibold text-black mb-2">
                                    Kode Pos
                                </label>
                                <input
                                    type="text"
                                    value={form.postalCode}
                                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                                    placeholder="Contoh: 75124"
                                    className="font-poppins w-full h-[38px] rounded-full border border-[#8C8E8D] px-4 text-sm text-black placeholder:text-black/50 placeholder:font-light focus:outline-none focus:border-[#141937]"
                                />
                            </div>
                        </div>

                        {/* Alamat Lengkap */}
                        <div>
                            <label className="font-poppins block text-[14px] font-semibold text-black mb-2">
                                Alamat Lengkap*
                            </label>
                            <textarea
                                required
                                rows={3}
                                value={form.address}
                                onChange={(e) => setForm({ ...form, address: e.target.value })}
                                placeholder="Nama jalan, nomor rumah, RT/RW, patokan (jika ada)"
                                className="font-poppins w-full min-h-[85px] rounded-[20px] border border-[#8C8E8D] px-5 py-3 text-sm text-black placeholder:text-black/50 placeholder:font-light focus:outline-none focus:border-[#141937] resize-none"
                            />
                        </div>

                        {/* Titik Lokasi Pengiriman (Peta Interaktif Geser Pin) */}
                        <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                <label className="font-poppins text-[14px] font-semibold text-black">
                                    Titik Lokasi Pengiriman (Maps)*
                                </label>
                                <button
                                    type="button"
                                    onClick={handleUseCurrentLocation}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-[#141937] hover:underline cursor-pointer"
                                >
                                    <LocateFixed className="w-3.5 h-3.5" />
                                    <span>Gunakan GPS</span>
                                </button>
                            </div>

                            <LocationPickerMap
                                lat={form.lat}
                                lng={form.lng}
                                onChange={({ lat, lng }) =>
                                    setForm((prev) => ({ ...prev, lat, lng }))
                                }
                                className="w-full h-[220px]"
                            />

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#8C8E8D]">
                                <span className="inline-flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-[#141937]" />
                                    Koordinat: {form.lat}, {form.lng}
                                </span>
                                {gpsStatus && (
                                    <span className="font-medium text-[#141937]">{gpsStatus}</span>
                                )}
                            </div>
                        </div>

                        {/* Metode Pembayaran */}
                        <div>
                            <label className="font-poppins block text-[14px] font-semibold text-black mb-2.5">
                                Metode Pembayaran*
                            </label>
                            <div className="flex flex-wrap gap-2.5">
                                {PAYMENT_METHODS.map((method) => {
                                    const isActive = form.paymentMethod === method;
                                    return (
                                        <button
                                            key={method}
                                            type="button"
                                            onClick={() => setForm({ ...form, paymentMethod: method })}
                                            className={`font-poppins px-4 py-2 rounded-[22px] text-[15px] sm:text-[17px] font-medium transition-colors cursor-pointer ${isActive
                                                    ? 'bg-[#121934] text-white border border-[#121934]'
                                                    : 'bg-white text-[#121934] border border-[#121934] hover:bg-[#121934]/5'
                                                }`}
                                        >
                                            {method}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Catatan (Opsional) */}
                        <div className="pt-1">
                            <label className="font-poppins block text-[14px] font-semibold text-black mb-2">
                                Catatan (Opsional)
                            </label>
                            <input
                                type="text"
                                value={form.notes}
                                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                placeholder="Tulis pesan tambahan untuk penjual atau kurir (jika ada)"
                                className="font-poppins w-full h-[39px] rounded-full border border-[#8C8E8D] px-5 text-sm text-black placeholder:text-black/50 placeholder:font-light focus:outline-none focus:border-[#141937]"
                            />
                        </div>
                    </div>

                    {/* KANAN: Ringkasan Pesanan */}
                    <div className="lg:col-span-5 rounded-[20px] border border-[#8C8E8D] p-5 sm:p-6 space-y-6 lg:sticky lg:top-24">
                        <h2 className="font-poppins text-xl font-bold text-black">
                            Ringkasan Pesanan
                        </h2>

                        {/* Daftar Produk */}
                        <div className="space-y-4">
                            {cart.map((item) => {
                                const itemKey = `${item.id}-${item.size}`;
                                const resolvedColor = resolveItemColor(item);
                                return (
                                    <div
                                        key={itemKey}
                                        className="flex items-center justify-between gap-3"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-[76px] h-[76px] rounded-lg bg-[#F5F5F4] overflow-hidden shrink-0">
                                                <img
                                                    src={item.image}
                                                    alt={item.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                            <div className="space-y-1 min-w-0">
                                                <p className="text-[14px] font-extrabold text-[#090F15] leading-snug truncate">
                                                    {item.name}
                                                </p>
                                                <p className="text-[11px] font-light text-[#090F15]">
                                                    Ukuran: {item.size}
                                                    {resolvedColor ? ` • Warna: ${resolvedColor}` : ''}
                                                </p>
                                                {!resolvedColor && (
                                                    <select
                                                        required
                                                        value={colorOverrides[itemKey] || ''}
                                                        onChange={(e) =>
                                                            setColorOverrides((prev) => ({
                                                                ...prev,
                                                                [itemKey]: e.target.value,
                                                            }))
                                                        }
                                                        className="mt-1 h-[28px] rounded-full border border-[#141937] px-2.5 text-[11px] font-poppins text-[#090F15] bg-white"
                                                    >
                                                        <option value="">Pilih Warna*</option>
                                                        {COLOR_CHOICES.map((c) => (
                                                            <option key={c} value={c}>
                                                                {c}
                                                            </option>
                                                        ))}
                                                    </select>
                                                )}
                                                <p className="text-[11px] text-[#8C8E8D]">
                                                    Jumlah: {item.qty}
                                                </p>
                                            </div>
                                        </div>

                                        <p className="text-[15px] font-light text-[#090F15] shrink-0">
                                            {formatRupiah(item.price * item.qty)}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>

                        <hr className="border-t border-black" />

                        {/* Rincian Biaya */}
                        <div className="space-y-5">
                            <div className="flex items-center justify-between text-[15px] text-[#090F15]">
                                <span className="font-light">Subtotal ({totalItems} barang)</span>
                                <span className="font-medium">{formatRupiah(subtotal)}</span>
                            </div>

                            <div className="flex items-center justify-between text-[15px] text-[#090F15]">
                                <span className="font-light">Biaya Pengiriman</span>
                                <span className="font-light text-right">Dihitung saat checkout</span>
                            </div>

                            <hr className="border-t border-black" />

                            <div>
                                <div className="flex items-center justify-between text-[16px] font-bold text-[#090F15]">
                                    <span>Total</span>
                                    <span>{formatRupiah(subtotal)}</span>
                                </div>
                                <p className="text-[11px] italic text-[#B3B3B3] text-right mt-1.5">
                                    *Belum termasuk biaya pengiriman
                                </p>
                            </div>

                            {/* Tombol Kirim Pesanan ke WhatsApp */}
                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full h-[60px] rounded-[10px] bg-[#141937] text-white text-[16px] sm:text-[17px] font-bold flex items-center justify-center gap-2.5 hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                            >
                                <WhatsAppIcon className="w-6 h-6 shrink-0" />
                                <span>
                                    {submitting ? 'Menyimpan Pesanan...' : 'Kirim Pesanan ke WhatsApp'}
                                </span>
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}