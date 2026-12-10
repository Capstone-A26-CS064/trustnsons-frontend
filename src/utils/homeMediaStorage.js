export const HOME_MEDIA_STORAGE_KEY = 'tns_home_media_v2';

export const DEFAULT_HOME_MEDIA = {
    heroImages: [
        '/images/shoot/hero-1.JPG',
        '/images/shoot/hero-2.JPG',
        '/images/shoot/hero-3.jpg',
        '/images/shoot/hero-4.JPG',
    ],
    heroInterval: 4500, // 4,5 detik
    quoteImages: [
        '/images/shoot/banner-1.JPG',
        '/images/shoot/banner-2.JPG',
        '/images/shoot/banner-3.JPG',
    ],
    quoteInterval: 4000, // 4 detik
    bestSellerBg: '/images/shoot/bg-bestseller.JPG',
    newArrivalsBg: '/images/shoot/bg-newarrivals.JPG',
    lookbookImages: [
        '/images/shoot/lookbook-1.JPG',
        '/images/shoot/lookbook-2.JPG',
        '/images/shoot/lookbook-3.JPG',
        '/images/shoot/lookbook-4.JPG',
        '/images/shoot/lookbook-5.JPG',
        '/images/shoot/lookbook-6.JPG',
        '/images/shoot/lookbook-7.JPG',
        '/images/shoot/lookbook-8.JPG',
    ],
};

export function loadHomeMedia() {
    try {
        const raw = localStorage.getItem(HOME_MEDIA_STORAGE_KEY);
        if (!raw) {
            return {
                ...DEFAULT_HOME_MEDIA,
                heroImages: [...DEFAULT_HOME_MEDIA.heroImages],
                quoteImages: [...DEFAULT_HOME_MEDIA.quoteImages],
                lookbookImages: [...DEFAULT_HOME_MEDIA.lookbookImages],
            };
        }

        const parsed = JSON.parse(raw);

        // Kompatibel jika data lama masih menyimpan 1 foto (heroBg / quoteBg)
        const heroImages =
            Array.isArray(parsed.heroImages) && parsed.heroImages.length > 0
                ? parsed.heroImages
                : parsed.heroBg
                    ? [parsed.heroBg]
                    : [...DEFAULT_HOME_MEDIA.heroImages];

        const quoteImages =
            Array.isArray(parsed.quoteImages) && parsed.quoteImages.length > 0
                ? parsed.quoteImages
                : parsed.quoteBg
                    ? [parsed.quoteBg]
                    : [...DEFAULT_HOME_MEDIA.quoteImages];

        return {
            heroImages,
            heroInterval: Number(parsed.heroInterval) || DEFAULT_HOME_MEDIA.heroInterval,
            quoteImages,
            quoteInterval: Number(parsed.quoteInterval) || DEFAULT_HOME_MEDIA.quoteInterval,
            bestSellerBg: parsed.bestSellerBg || DEFAULT_HOME_MEDIA.bestSellerBg,
            newArrivalsBg: parsed.newArrivalsBg || DEFAULT_HOME_MEDIA.newArrivalsBg,
            lookbookImages:
                Array.isArray(parsed.lookbookImages) && parsed.lookbookImages.length > 0
                    ? parsed.lookbookImages
                    : [...DEFAULT_HOME_MEDIA.lookbookImages],
        };
    } catch {
        return {
            ...DEFAULT_HOME_MEDIA,
            heroImages: [...DEFAULT_HOME_MEDIA.heroImages],
            quoteImages: [...DEFAULT_HOME_MEDIA.quoteImages],
            lookbookImages: [...DEFAULT_HOME_MEDIA.lookbookImages],
        };
    }
}

export function saveHomeMedia(media) {
    localStorage.setItem(HOME_MEDIA_STORAGE_KEY, JSON.stringify(media));
    window.dispatchEvent(new Event('tns_home_media_updated'));
}

export function resetHomeMedia() {
    localStorage.removeItem(HOME_MEDIA_STORAGE_KEY);
    window.dispatchEvent(new Event('tns_home_media_updated'));
    return {
        ...DEFAULT_HOME_MEDIA,
        heroImages: [...DEFAULT_HOME_MEDIA.heroImages],
        quoteImages: [...DEFAULT_HOME_MEDIA.quoteImages],
        lookbookImages: [...DEFAULT_HOME_MEDIA.lookbookImages],
    };
}

// Kompres otomatis agar foto yang di-upload ringan & aman masuk localStorage
export function compressImageFile(file, { maxWidth = 1280, quality = 0.76 } = {}) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('Format gambar tidak valid.'));
            img.onload = () => {
                let { width, height } = img;
                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}