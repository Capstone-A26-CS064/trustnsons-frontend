import { Link, useLocation } from 'react-router-dom';
import BrandLogo from '../common/BrandLogo';

const rawAdminWa = import.meta.env.VITE_ADMIN_WA || '6285787666577';
const adminWaNumber = rawAdminWa.replace(/\D/g, '').replace(/^0/, '62');
const whatsappUrl = `https://wa.me/${adminWaNumber}`;

function InstagramIcon({ className = 'w-[30px] h-[30px]' }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden="true"
        >
            <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
            <circle cx="12" cy="12" r="4.2" />
            <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
    );
}

function TikTokIcon({ className = 'w-[30px] h-[30px]' }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
            <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1-2.59-2.59 2.59 2.59 0 0 1 2.59-2.59c.28 0 .54.04.79.12V9.68a5.69 5.69 0 0 0-.79-.05 5.68 5.68 0 0 0-5.68 5.68A5.68 5.68 0 0 0 9.86 21a5.68 5.68 0 0 0 5.68-5.68V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.28 4.28 0 0 1-3.24-1.48Z" />
        </svg>
    );
}

function WhatsAppIcon({ className = 'w-[30px] h-[30px]' }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden="true"
        >
            <path d="M12 2.75a9.25 9.25 0 0 0-7.97 13.95L3 21l4.42-1.15A9.25 9.25 0 1 0 12 2.75Z" />
            <path
                fill="currentColor"
                stroke="none"
                d="M15.48 13.8c-.2-.1-1.17-.58-1.35-.64-.18-.07-.31-.1-.45.1-.13.2-.51.64-.63.77-.11.13-.23.15-.43.05-.2-.1-.84-.31-1.6-.99-.59-.53-.99-1.18-1.1-1.38-.12-.2-.01-.31.09-.4.09-.09.2-.23.3-.35.1-.11.13-.2.2-.33.06-.13.03-.25-.02-.35-.05-.1-.45-1.07-.61-1.47-.16-.39-.32-.33-.45-.34h-.38c-.13 0-.35.05-.53.25-.18.2-.7.68-.7 1.66s.71 1.92.81 2.05c.1.13 1.4 2.14 3.4 3 .48.21.85.33 1.14.42.48.15.92.13 1.26.08.39-.06 1.17-.48 1.34-.94.16-.46.16-.86.11-.94-.05-.08-.18-.13-.38-.23Z"
            />
        </svg>
    );
}

export default function Footer({ className = '' }) {
    const { pathname } = useLocation();

    const handleLinkClick = (targetPath) => {
        if (pathname === targetPath) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    return (
        <footer className={`w-full bg-[#141937] text-white ${className}`}>
            <div className="max-w-[1212px] mx-auto px-6 py-8 min-h-[160px] flex flex-col md:flex-row items-center justify-between gap-6">
                <Link
                    to="/"
                    onClick={() => handleLinkClick('/')}
                    className="flex items-center hover:opacity-85 transition-opacity"
                    aria-label="Trust & Sons Beranda"
                >
                    <BrandLogo variant="light" className="h-[46px] sm:h-[52px] w-auto" />
                </Link>

                <p className="text-center text-base sm:text-[21px] font-normal text-white">
                    Are you the store owner?{' '}
                    <Link
                        to="/admin/login"
                        onClick={() => handleLinkClick('/admin/login')}
                        className="underline underline-offset-4 hover:opacity-75 transition-opacity"
                    >
                        Log in here
                    </Link>
                </p>

                <div className="flex items-center gap-[15px]">
                    <a
                        href="https://www.instagram.com/trustnsons/"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram Trust & Sons"
                        className="text-white hover:opacity-70 transition-opacity"
                    >
                        <InstagramIcon className="w-[30px] h-[30px]" />
                    </a>
                    <a
                        href="https://www.tiktok.com/@trustnsons.id"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="TikTok Trust & Sons"
                        className="text-white hover:opacity-70 transition-opacity"
                    >
                        <TikTokIcon className="w-[30px] h-[30px]" />
                    </a>
                    <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="WhatsApp Trust & Sons"
                        className="text-white hover:opacity-70 transition-opacity"
                    >
                        <WhatsAppIcon className="w-[30px] h-[30px]" />
                    </a>
                </div>
            </div>
        </footer>
    );
}