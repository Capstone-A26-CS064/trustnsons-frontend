import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ShoppingBag, User } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../common/BrandLogo';
import ProductsStatus from '../common/ProductsStatus';
import Footer from './Footer';

export default function CustomerLayout() {
    const { totalItems } = useCart();
    const { user } = useAuth();
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    const handleNavClick = (targetPath) => {
        if (pathname === targetPath) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const navLinkClass = ({ isActive }) =>
        `relative h-[53px] flex items-center whitespace-nowrap text-[11px] sm:text-[12px] tracking-normal transition-colors ${isActive
            ? 'font-bold text-[#111111]'
            : 'font-normal text-[#111111] hover:opacity-65'
        }`;

    const userLabel = user
        ? `Masuk sebagai ${user.name || user.email || 'Pelanggan'}`
        : 'Masuk / Daftar';

    return (
        <div className="min-h-screen flex flex-col bg-white overflow-x-clip">
            <header className="fixed top-4 sm:top-10 left-0 right-0 z-50 px-3 sm:px-4 flex justify-center pointer-events-none">
                <nav
                    aria-label="Main navigation"
                    className="pointer-events-auto w-full max-w-[648px] h-[53px] bg-white rounded-[30px] shadow-[0_10px_100px_#D3D1CE] px-3.5 sm:px-7 gap-2 flex items-center justify-between"
                >
                    <Link
                        to="/"
                        onClick={() => handleNavClick('/')}
                        className="w-[34px] sm:w-[41px] h-[41px] flex items-center justify-center shrink-0 select-none"
                        aria-label="Trust & Sons Beranda"
                    >
                        <BrandLogo variant="dark" className="h-[28px] sm:h-[34px] w-auto" />
                    </Link>

                    <div className="flex items-center gap-3 sm:gap-[25.5px] min-w-0">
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

                    <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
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
                            title={userLabel}
                            aria-label={userLabel}
                            className="relative p-1 text-[#111111] hover:opacity-65 transition-opacity"
                        >
                            <User className="w-[17px] h-[17px]" strokeWidth={1.8} />
                            {user && (
                                <span
                                    className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white"
                                    aria-hidden="true"
                                />
                            )}
                        </Link>
                    </div>
                </nav>
            </header>

            <main className="flex-1">
                <Outlet />
                <ProductsStatus />
            </main>

            <Footer />
        </div>
    );
}