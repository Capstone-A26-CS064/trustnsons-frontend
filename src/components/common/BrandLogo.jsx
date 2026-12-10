const LOGO_MAP = {
    dark: '/images/logo-tns-dark.png',
    light: '/images/logo-tns-light.png',
    hero: '/images/logo-tns-hero.png',
};

export default function BrandLogo({
    variant = 'dark',
    className = 'h-8 w-auto',
    alt = 'Trust & Sons',
}) {
    return (
        <img
            src={LOGO_MAP[variant] || LOGO_MAP.dark}
            alt={alt}
            className={`object-contain select-none ${className}`}
            draggable={false}
        />
    );
}