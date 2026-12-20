import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ProductCard from '../../components/common/ProductCard';
import { useOrders } from '../../context/OrderContext';
import {
    DEFAULT_HOME_MEDIA,
    HOME_MEDIA_STORAGE_KEY,
    loadHomeMedia,
} from '../../utils/homeMediaStorage';
import { fetchBestSellersApi } from '../../utils/productApi';
import BrandLogo from '../../components/common/BrandLogo';

const ORDER_STEPS = [
    '01. Pilih Produk',
    '02. Isi Form Pemesanan & Kirim ke WA',
    '03. Bayar & Tunggu Konfirmasi Admin',
];

const rawAdminWa = import.meta.env.VITE_ADMIN_WA || '6285787666577';
const adminWaNumber = rawAdminWa.replace(/\D/g, '').replace(/^0/, '62');

function InstagramIcon({ className = 'w-6 h-6' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
            <circle cx="12" cy="12" r="4.2" />
            <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
    );
}

function TikTokIcon({ className = 'w-6 h-6' }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
            <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1-2.59-2.59 2.59 2.59 0 0 1 2.59-2.59c.28 0 .54.04.79.12V9.68a5.69 5.69 0 0 0-.79-.05 5.68 5.68 0 0 0-5.68 5.68A5.68 5.68 0 0 0 9.86 21a5.68 5.68 0 0 0 5.68-5.68V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.28 4.28 0 0 1-3.24-1.48Z" />
        </svg>
    );
}

function WhatsAppIcon({ className = 'w-6 h-6' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M12 2.75a9.25 9.25 0 0 0-7.97 13.95L3 21l4.42-1.15A9.25 9.25 0 1 0 12 2.75Z" />
            <path
                fill="currentColor"
                stroke="none"
                d="M15.48 13.8c-.2-.1-1.17-.58-1.35-.64-.18-.07-.31-.1-.45.1-.13.2-.51.64-.63.77-.11.13-.23.15-.43.05-.2-.1-.84-.31-1.6-.99-.59-.53-.99-1.18-1.1-1.38-.12-.2-.01-.31.09-.4.09-.09.2-.23.3-.35.1-.11.13-.2.2-.33.06-.13.03-.25-.02-.35-.05-.1-.45-1.07-.61-1.47-.16-.39-.32-.33-.45-.34h-.38c-.13 0-.35.05-.53.25-.18.2-.7.68-.7 1.66s.71 1.92.81 2.05c.1.13 1.4 2.14 3.4 3 .48.21.85.33 1.14.42.48.15.92.13 1.26.08.39-.06 1.17-.48 1.34-.94.16-.46.16-.86.11-.94-.05-.08-.18-.13-.38-.23Z"
            />
        </svg>
    );
}

export default function HomePage() {
    const { products } = useOrders();
    const [homeMedia, setHomeMedia] = useState(() => loadHomeMedia());
    const [apiBestSellers, setApiBestSellers] = useState(null);

    const [heroIndex, setHeroIndex] = useState(0);

    const [quoteSlide, setQuoteSlide] = useState(0);
    const [quoteAnimate, setQuoteAnimate] = useState(true);

    const heroImages = homeMedia.heroImages?.length
        ? homeMedia.heroImages
        : DEFAULT_HOME_MEDIA.heroImages;

    const quoteImages = homeMedia.quoteImages?.length
        ? homeMedia.quoteImages
        : DEFAULT_HOME_MEDIA.quoteImages;

    useEffect(() => {
        const syncMedia = () => {
            setHomeMedia(loadHomeMedia());
            setHeroIndex(0);
            setQuoteAnimate(false);
            setQuoteSlide(0);
        };
        const handleStorage = (e) => {
            if (e.key === HOME_MEDIA_STORAGE_KEY || e.key === null) syncMedia();
        };
        window.addEventListener('tns_home_media_updated', syncMedia);
        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('tns_home_media_updated', syncMedia);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    useEffect(() => {
        if (heroImages.length <= 1) {
            setHeroIndex(0);
            return;
        }
        const timer = setInterval(() => {
            setHeroIndex((prev) => (prev + 1) % heroImages.length);
        }, homeMedia.heroInterval || 4500);
        return () => clearInterval(timer);
    }, [heroImages.length, homeMedia.heroInterval]);

    useEffect(() => {
        if (quoteImages.length <= 1) {
            setQuoteSlide(0);
            return;
        }
        const timer = setInterval(() => {
            setQuoteAnimate(true);
            setQuoteSlide((prev) => (prev >= quoteImages.length ? 1 : prev + 1));
        }, homeMedia.quoteInterval || 4000);
        return () => clearInterval(timer);
    }, [quoteImages.length, homeMedia.quoteInterval]);

    useEffect(() => {
        if (quoteImages.length > 1 && quoteSlide === quoteImages.length) {
            const snap = setTimeout(() => {
                setQuoteAnimate(false);
                setQuoteSlide(0);
            }, 750);
            return () => clearTimeout(snap);
        }
    }, [quoteSlide, quoteImages.length]);

    useEffect(() => {
        let active = true;
        const loadBestSellers = async () => {
            try {
                const res = await fetchBestSellersApi();
                if (active && Array.isArray(res.products) && res.products.length > 0) {
                    setApiBestSellers(res.products);
                }
            } catch {
                // fallback ke daftar katalog jika endpoint belum tersedia
            }
        };

        loadBestSellers();

        const handleUpdate = () => loadBestSellers();
        const handleStorage = (e) => {
            if (e.key === 'tns_best_sellers_sync') loadBestSellers();
        };
        window.addEventListener('tns_best_sellers_updated', handleUpdate);
        window.addEventListener('storage', handleStorage);
        return () => {
            active = false;
            window.removeEventListener('tns_best_sellers_updated', handleUpdate);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    const catalogList = products.filter(
        (item) => item.publishStatus !== 'Arsip'
    );
    const bestSellers =
        apiBestSellers && apiBestSellers.length > 0
            ? apiBestSellers.slice(0, 3)
            : catalogList.slice(0, 3);

    const getProductSortTime = (item) => {
        const raw = item?.createdAt || item?.created_at || item?.updatedAt || item?.updated_at;
        if (!raw) return 0;
        const ts = Date.parse(raw);
        return Number.isNaN(ts) ? 0 : ts;
    };
    const getBatchNumber = (item) => {
        const match = String(item?.batchName || item?.batch_name || '').match(/(\d+)/);
        return match ? Number(match[1]) : 0;
    };
    const getNumericId = (item) => {
        const num = Number(item?.id);
        return Number.isFinite(num) ? num : -1;
    };

    const newArrivals = [...catalogList]
        .sort((a, b) => {
            const timeDiff = getProductSortTime(b) - getProductSortTime(a);
            if (timeDiff !== 0) return timeDiff;
            const batchDiff = getBatchNumber(b) - getBatchNumber(a);
            if (batchDiff !== 0) return batchDiff;
            return getNumericId(b) - getNumericId(a);
        })
        .slice(0, 3);

    const rawLookbook = homeMedia.lookbookImages?.length
        ? homeMedia.lookbookImages
        : DEFAULT_HOME_MEDIA.lookbookImages;

    const lookbookTrack = [];
    while (lookbookTrack.length < Math.max(6, rawLookbook.length)) {
        lookbookTrack.push(...rawLookbook);
    }

    const quoteTrack =
        quoteImages.length > 1 ? [...quoteImages, quoteImages[0]] : quoteImages;
    const activeQuoteDot = quoteSlide % quoteImages.length;

    return (
        <div className="bg-white overflow-x-hidden">
            <section className="pt-[130px] sm:pt-[180px] pb-16 flex flex-col items-center">
                <div className="relative w-full h-[460px] sm:h-[614px] overflow-hidden bg-neutral-900">
                    {heroImages.map((src, idx) => (
                        <img
                            key={`hero-${idx}`}
                            src={src}
                            alt={`Trust & Sons Hero ${idx + 1}`}
                            className={`absolute inset-0 w-full h-full object-cover grayscale brightness-75 transition-opacity duration-1000 ease-in-out ${idx === heroIndex ? 'opacity-100' : 'opacity-0'
                                }`}
                        />
                    ))}

                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center drop-shadow-[0_4px_4px_rgba(0,0,0,0.25)]">
                        <h1 className="sr-only">Trust &amp; Sons</h1>
                        <BrandLogo
                            variant="hero"
                            className="w-[260px] sm:w-[420px] lg:w-[540px] max-w-[85vw] h-auto drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
                        />

                        <Link
                            to="/katalog"
                            className="mt-5 inline-flex items-center justify-center gap-2 min-w-[213px] h-[38px] px-6 rounded-full border border-white text-white text-[17px] font-normal hover:bg-white hover:text-[#090F15] transition-colors"
                        >
                            <span>Jelajahi Sekarang</span>
                            <ArrowRight className="w-[17px] h-[17px]" strokeWidth={1.8} />
                        </Link>
                    </div>

                    {heroImages.length > 1 && (
                        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2">
                            {heroImages.map((_, idx) => (
                                <button
                                    key={`hero-dot-${idx}`}
                                    type="button"
                                    onClick={() => setHeroIndex(idx)}
                                    aria-label={`Slide Hero ${idx + 1}`}
                                    className={`h-1.5 rounded-full transition-all duration-500 cursor-pointer ${idx === heroIndex
                                        ? 'w-6 bg-white'
                                        : 'w-1.5 bg-white/45 hover:bg-white/75'
                                        }`}
                                />
                            ))}
                        </div>
                    )}
                </div>

                <div className="mt-14 flex flex-col items-center">
                    <p className="font-poppins text-[15px] font-normal text-black leading-[35px]">
                        Find Us On:
                    </p>
                    <div className="mt-1 flex items-center justify-center gap-[23px] text-black">
                        <a
                            href="https://www.instagram.com/trustnsons/"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Instagram Trust & Sons"
                            className="hover:opacity-60 transition-opacity"
                        >
                            <InstagramIcon className="w-6 h-6" />
                        </a>
                        <a
                            href="https://www.tiktok.com/@trustnsons.id"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="TikTok Trust & Sons"
                            className="hover:opacity-60 transition-opacity"
                        >
                            <TikTokIcon className="w-6 h-6" />
                        </a>
                        <a
                            href={`https://wa.me/${adminWaNumber}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="WhatsApp Trust & Sons"
                            className="hover:opacity-60 transition-opacity"
                        >
                            <WhatsAppIcon className="w-6 h-6" />
                        </a>
                    </div>
                </div>
            </section>

            <section className="pb-16">
                <div className="w-full overflow-hidden py-2">
                    <div className="animate-marquee-right">
                        <div className="flex items-center gap-8 pr-8 shrink-0">
                            {lookbookTrack.map((src, idx) => (
                                <div
                                    key={`track1-${idx}`}
                                    className="w-[220px] h-[305px] sm:w-[276px] sm:h-[383px] bg-[#D9D9D9] overflow-hidden shrink-0"
                                >
                                    <img
                                        src={src}
                                        alt={`Trust & Sons Lookbook ${idx + 1}`}
                                        className="w-full h-full object-cover"
                                        loading="lazy"
                                    />
                                </div>
                            ))}
                        </div>

                        <div className="flex items-center gap-8 pr-8 shrink-0" aria-hidden="true">
                            {lookbookTrack.map((src, idx) => (
                                <div
                                    key={`track2-${idx}`}
                                    className="w-[220px] h-[305px] sm:w-[276px] sm:h-[383px] bg-[#D9D9D9] overflow-hidden shrink-0"
                                >
                                    <img
                                        src={src}
                                        alt=""
                                        className="w-full h-full object-cover"
                                        loading="lazy"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="pt-16 pb-20 sm:pt-20 sm:pb-28 bg-white">
                    <div className="max-w-[1212px] mx-auto px-6 text-center">
                        <h2 className="font-poppins text-[24px] sm:text-[28.7px] font-bold text-[#090F15] leading-[43px] uppercase">
                            HOW TO ORDER?
                        </h2>
                    </div>

                    <div className="mt-12 sm:mt-16 w-full overflow-hidden py-2">
                        <div
                            className="animate-marquee-right"
                            style={{ animationDuration: '28s', animationDirection: 'reverse' }}
                        >
                            <div className="flex items-center gap-16 sm:gap-28 lg:gap-[200px] pr-16 sm:pr-28 lg:pr-[200px] shrink-0 font-poppins text-[14px] sm:text-[15px] font-normal text-black whitespace-nowrap">
                                {[...ORDER_STEPS, ...ORDER_STEPS].map((step, idx) => (
                                    <p key={`order-step-1-${idx}`}>{step}</p>
                                ))}
                            </div>

                            <div
                                className="flex items-center gap-16 sm:gap-28 lg:gap-[200px] pr-16 sm:pr-28 lg:pr-[200px] shrink-0 font-poppins text-[14px] sm:text-[15px] font-normal text-black whitespace-nowrap"
                                aria-hidden="true"
                            >
                                {[...ORDER_STEPS, ...ORDER_STEPS].map((step, idx) => (
                                    <p key={`order-step-2-${idx}`}>{step}</p>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="relative w-full h-[240px] sm:h-[307px] bg-neutral-900 overflow-hidden">
                    <div
                        className={`flex h-full w-full ${quoteAnimate ? 'transition-transform duration-700 ease-in-out' : ''
                            }`}
                        style={{ transform: `translate3d(-${quoteSlide * 100}%, 0, 0)` }}
                    >
                        {quoteTrack.map((src, idx) => (
                            <div key={`quote-${idx}`} className="w-full h-full shrink-0">
                                <img
                                    src={src}
                                    alt={`Crafted for Everyday ${idx + 1}`}
                                    className="w-full h-full object-cover grayscale brightness-50"
                                />
                            </div>
                        ))}
                    </div>

                    <div className="absolute inset-0 z-10 flex items-center justify-center px-4 pointer-events-none">
                        <h2 className="text-[28px] sm:text-[39px] font-normal text-white text-center leading-[63px] drop-shadow">
                            NEW COLLECTION
                        </h2>
                    </div>

                    {quoteImages.length > 1 && (
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2">
                            {quoteImages.map((_, idx) => (
                                <button
                                    key={`quote-dot-${idx}`}
                                    type="button"
                                    onClick={() => {
                                        setQuoteAnimate(true);
                                        setQuoteSlide(idx);
                                    }}
                                    aria-label={`Slide Banner Tengah ${idx + 1}`}
                                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${idx === activeQuoteDot
                                        ? 'w-5 bg-white'
                                        : 'w-1.5 bg-white/45 hover:bg-white/75'
                                        }`}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className="pt-4">
                <div className="max-w-[1212px] mx-auto px-6 mb-10">
                    <h2 className="text-[32px] sm:text-[39px] font-bold text-black leading-tight">
                        Terlaris Bulan Ini
                    </h2>
                </div>

                <div className="relative w-full bg-[#161C40] py-[50px] px-6 overflow-hidden">
                    <img
                        src={homeMedia.bestSellerBg}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-luminosity pointer-events-none"
                    />

                    <div className="relative max-w-[1212px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-[84px]">
                        {bestSellers.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                </div>
            </section>

            <section className="pt-16">
                <div className="max-w-[1212px] mx-auto px-6 mb-10">
                    <h2 className="text-[32px] sm:text-[39px] font-bold text-black leading-tight">
                        Produk Terbaru
                    </h2>
                </div>

                <div className="relative w-full bg-[#392D2D] py-[50px] px-6 overflow-hidden">
                    <img
                        src={homeMedia.newArrivalsBg}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-luminosity pointer-events-none"
                    />

                    <div className="relative max-w-[1212px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-[84px]">
                        {newArrivals.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                </div>

                <div className="pt-16 pb-20 flex justify-center px-6">
                    <Link
                        to="/katalog"
                        className="inline-flex items-center justify-center gap-2 w-full sm:w-auto sm:min-w-[255px] max-w-[290px] h-[45px] px-5 border border-black text-[18px] sm:text-[21.5px] font-normal text-[#090F15] hover:bg-black hover:text-white transition-colors"
                    >
                        <span>Lihat Semua Produk</span>
                        <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
                    </Link>
                </div>
            </section>
        </div>
    );
}