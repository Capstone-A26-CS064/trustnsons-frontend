import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
    LayoutGrid,
    FileText,
    Package,
    Sparkles,
    Images,
    LogOut,
    UserCircle2,
    Menu,
    X,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { useOrders } from '../../context/OrderContext';
import ProductsStatus from '../common/ProductsStatus';
import { clearAdminToken } from '../../utils/api';

const NAV_ITEMS = [
    { to: '/admin', label: 'Dasbor Utama', icon: LayoutGrid, end: true },
    { to: '/admin/pesanan', label: 'Manajemen Pesanan', icon: FileText },
    { to: '/admin/produk', label: 'Produk & Stok', icon: Package },
    { to: '/admin/beranda', label: 'Tampilan Beranda', icon: Images },
    { to: '/admin/mockup', label: 'AI Mockup Generator', icon: Sparkles, hasAiStar: true },
];

export default function AdminLayout() {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const { refreshOrders, ordersLoading, ordersError } = useOrders();

    // Muat pesanan terbaru setiap kali pindah halaman admin
    useEffect(() => {
        refreshOrders();
    }, [refreshOrders, pathname]);
    const [desktopOpen, setDesktopOpen] = useState(true);
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleLogout = () => {
        clearAdminToken();
        navigate('/admin/login');
    };

    const renderSidebarContent = (isMobile = false) => (
        <div className="flex flex-col justify-between h-full py-8 px-5 bg-white overflow-y-auto">
            {/* Atas: Logo + ADMIN badge + Tombol Garis 3 + Menu */}
            <div className="space-y-8">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <BrandLogo variant="dark" className="h-[36px] w-auto" />
                        <span className="font-poppins bg-[#141937] text-white text-[9.5px] font-medium px-2.5 py-0.5 rounded-full shadow-xs">
                            ADMIN
                        </span>
                    </div>

                    {isMobile ? (
                        <button
                            type="button"
                            onClick={() => setMobileOpen(false)}
                            aria-label="Tutup Sidebar"
                            className="p-1.5 rounded-lg text-[#141937] hover:bg-[#E1E1D9]/60 transition-colors cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setDesktopOpen(false)}
                            title="Sembunyikan Sidebar"
                            aria-label="Sembunyikan Sidebar"
                            className="p-1.5 rounded-lg text-[#141937] hover:bg-[#E1E1D9]/60 transition-colors cursor-pointer"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                    )}
                </div>

                <nav className="space-y-2.5">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.end}
                                onClick={() => setMobileOpen(false)}
                                className={({ isActive }) =>
                                    `font-poppins flex items-center gap-2.5 px-3.5 py-2 rounded-[20px] text-[14.5px] font-medium transition-colors ${isActive
                                        ? 'bg-[#141937] text-white'
                                        : 'text-[#141937] hover:bg-[#E1E1D9]/60'
                                    }`
                                }
                            >
                                <Icon className="w-4 h-4 shrink-0" />
                                <span className="truncate">{item.label}</span>
                                {item.hasAiStar && (
                                    <Sparkles className="w-3.5 h-3.5 text-[#718495] shrink-0" />
                                )}
                            </NavLink>
                        );
                    })}
                </nav>
            </div>

            {/* Bawah: Keluar, Divider, Admin T&S */}
            <div className="space-y-3.5 pt-6">
                <button
                    type="button"
                    onClick={handleLogout}
                    className="font-poppins w-full flex items-center gap-2.5 px-2.5 py-1 text-[14.5px] font-medium text-[#141937] hover:text-[#A60F0F] transition-colors cursor-pointer"
                >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar</span>
                </button>

                <hr className="border-[#8C8E8D]/60" />

                <div className="font-poppins flex items-center gap-2.5 px-2.5 pt-1 text-[14.5px] font-medium text-[#141937]">
                    <UserCircle2 className="w-4 h-4" />
                    <span>Admin T&amp;S</span>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen flex relative bg-[#E1E1D9]">
            {/* Latar Foto Toko dengan Overlay #E1E1D9 80% */}
            <img
                src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80"
                alt="Store Background"
                className="fixed inset-0 w-full h-full object-cover grayscale opacity-20 pointer-events-none"
            />
            <div className="fixed inset-0 bg-[#E1E1D9]/80 pointer-events-none" />

            {/* Sidebar Desktop Fixed Full-Height */}
            <aside
                className={`hidden lg:block fixed top-0 left-0 h-screen w-[248px] z-30 shadow-xs transition-transform duration-300 ease-in-out ${desktopOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
            >
                {renderSidebarContent(false)}
            </aside>

            {/* Drawer Sidebar Mobile */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-black/40"
                        onClick={() => setMobileOpen(false)}
                    />
                    <div className="relative w-[280px] max-w-[85vw] h-full z-10">
                        {renderSidebarContent(true)}
                    </div>
                </div>
            )}

            {/* Area Konten Utama */}
            <div
                className={`relative z-10 flex-1 min-w-0 flex flex-col transition-[padding] duration-300 ease-in-out ${desktopOpen ? 'lg:pl-[248px]' : 'lg:pl-0'
                    }`}
            >
                {/* Topbar Mobile */}
                <div className="lg:hidden bg-white px-4 py-3 flex items-center justify-between border-b border-black/10">
                    <button
                        type="button"
                        onClick={() => setMobileOpen(true)}
                        aria-label="Buka Sidebar"
                        className="p-1.5 rounded-lg text-[#141937] cursor-pointer"
                    >
                        <Menu className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-2">
                        <BrandLogo variant="dark" className="h-7 w-auto" />
                        <span className="font-poppins bg-[#141937] text-white text-[9px] font-medium px-2 py-0.5 rounded-full">
                            ADMIN
                        </span>
                    </div>
                    <div className="w-8" />
                </div>

                <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-7 py-8 lg:py-10 transition-all duration-300">
                    {/* Tombol Garis 3 untuk memunculkan lagi sidebar saat sedang disembunyikan */}
                    {!desktopOpen && (
                        <div className="hidden lg:block mb-5">
                            <button
                                type="button"
                                onClick={() => setDesktopOpen(true)}
                                title="Tampilkan Sidebar"
                                aria-label="Tampilkan Sidebar"
                                className="w-10 h-10 rounded-[12px] bg-white text-[#141937] shadow-xs border border-black/5 inline-flex items-center justify-center hover:bg-[#141937] hover:text-white transition-colors cursor-pointer"
                            >
                                <Menu className="w-5 h-5" />
                            </button>
                        </div>
                    )}

                    {(ordersLoading || ordersError) && (
                        <p role="status" className="text-sm text-[#8C8E8D] mb-2">
                            {ordersLoading ? 'Memuat pesanan...' : ordersError}
                        </p>
                    )}
                    <Outlet />
                    <ProductsStatus />
                </main>
            </div>
        </div>
    );
}