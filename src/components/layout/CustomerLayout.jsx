import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ShoppingBag, User } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext'; // <-- TAMBAHAN 1
import BrandLogo from '../common/BrandLogo';
import ProductsStatus from '../common/ProductsStatus';
import Footer from './Footer';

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

export default function CustomerLayout() {
    const { totalItems } = useCart();
    const { user } = useAuth(); // <-- TAMBAHAN 2
    const { pathname } = useLocation();

    // Otomatis mulai dari paling atas tiap kali pindah halaman
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    // Naik mulus ke atas kalau klik menu halaman yang sedang aktif
    const handleNavClick = (targetPath) => {
        if (pathname === targetPath) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const navLinkClass = ({ isActive }) =>
        `relative h-[53px] flex items-center text-[12px] tracking-normal transition-colors ${isActive
            ? 'font-bold text-[#111111]'
            : 'font-normal text-[#111111] hover:opacity-65'
        }`;

    return (
        <div className="min-h-screen flex flex-col bg-white">
            {/* FLOATING PILL NAVBAR */}
            <header className="fixed top-6 sm:top-10 left-0 right-0 z-50 px-4 flex justify-center pointer-events-none">
                <nav
                    aria-label="Main navigation"
                    className="pointer-events-auto w-full max-w-[648px] h-[53px] bg-white rounded-[30px] shadow-[0_10px_100px_#D3D1CE] px-5 sm:px-7 flex items-center justify-between"
                >
                    {/* Logo Monogram T&S */}
                    <Link
                        to="/"
                        onClick={() => handleNavClick('/')}
                        className="w-[41px] h-[41px] flex items-center justify-center shrink-0 select-none"
                        aria-label="Trust & Sons Beranda"
                    >
                        <BrandLogo variant="dark" className="h-[34px] w-auto" />
                    </Link>

                    {/* Menu Tengah */}
                    <div className="flex items-center gap-5 sm:gap-[25.5px]">
                        <NavLink to="/" end onClick={() => handleNavClick('/')} className={navLinkClass}>
                            {({ isActive }) => (
                                <>
                                    <span>Beranda</span>
                                    {isActive && (
                                        <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-black" />
                                    )}
                                </>
                            )}
                        </NavLink>

                        <NavLink to="/katalog" onClick={() => handleNavClick('/katalog')} className={navLinkClass}>
                            {({ isActive }) => (
                                <>
                                    <span>Katalog</span>
                                    {isActive && (
                                        <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-black" />
                                    )}
                                </>
                            )}
                        </NavLink>

                        {/* <-- TAMBAHAN 3: Cuma tampil kalau user sudah login */}
                        {user && (
                            <NavLink to="/pesanan-saya" onClick={() => handleNavClick('/pesanan-saya')} className={navLinkClass}>
                                {({ isActive }) => (
                                    <>
                                        <span>Pesanan Saya</span>
                                        {isActive && (
                                            <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-black" />
                                        )}
                                    </>
                                )}
                            </NavLink>
                        )}
                    </div>

                    {/* Ikon Kanan: Keranjang & Akun */}
                    <div className="flex items-center gap-2.5 shrink-0">
                        <Link
                            to="/keranjang"
                            onClick={() => handleNavClick('/keranjang')}
                            aria-label="Keranjang Belanja"
                            className="relative p-1 text-[#111111] hover:opacity-65 transition-opacity"
                        >
                            <ShoppingBag className="w-[18.5px] h-[18.5px]" strokeWidth={1.8} />
                            {user && totalItems > 0 && (
                                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#141937] text-white text-[10px] font-bold flex items-center justify-center leading-none">
                                    {totalItems}
                                </span>
                            )}
                        </Link>

                        <Link
                            to="/login"
                            onClick={() => handleNavClick('/login')}
                            aria-label="Akun Pelanggan"
                            className="p-1 text-[#111111] hover:opacity-65 transition-opacity"
                        >
                            <User className="w-[17px] h-[17px]" strokeWidth={1.8} />
                        </Link>
                    </div>
                </nav>
            </header>

            {/* KONTEN HALAMAN */}
            <main className="flex-1">
                <Outlet />
                <ProductsStatus />
            </main>

            {/* FOOTER (#141937) */}
            <Footer />
        </div>
    );
}