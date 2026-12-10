export const INITIAL_PRODUCTS = [
    {
        id: 'tns-fortis',
        name: 'TNS Fortis',
        category: 'Longsleeve',
        price: 185000,
        image: '/images/products/fortis-front.png',
        backImage: '/images/products/fortis-back.png',
        images: [
            '/images/products/fortis-front.png',
            '/images/products/fortis-back.png',
        ],
        sizes: ['S', 'M', 'L', 'XL'],
        variants: { S: 5, M: 5, L: 5, XL: 5 },
        material: 'Cotton Combed 20s Heavyweight',
        fit: 'Boxy / Relaxed Fit',
        description:
            'Longsleeve hitam Trust & Sons seri Fortis dengan aksen garis minimalis di bagian depan dan grafis statement di punggung. Nyaman dipakai harian maupun layering.',
    },
    {
        id: 'tns-essence-white',
        name: 'TNS Essence #White',
        category: 'Workshirt',
        price: 250000,
        image: '/images/products/essence-white-front.png',
        backImage: '/images/products/essence-white-back.png',
        images: [
            '/images/products/essence-white-front.png',
            '/images/products/essence-white-back.png',
        ],
        sizes: ['S', 'M', 'L', 'XL'],
        variants: { S: 1, M: 0, L: 0, XL: 0 },
        material: 'American Drill Premium',
        fit: 'Boxy Workshirt Fit',
        description:
            'Workshirt putih bersih seri Essence dengan dua saku dada berpenutup, detail logo Trust & Sons di depan, dan grafis tipografi kontras di bagian belakang. Stok terbatas, tersisa ukuran S.',
    },
    {
        id: 'tns-essence-black',
        name: 'TNS Essence #Black',
        category: 'Workshirt',
        price: 250000,
        image: '/images/products/essence-black-front.png',
        backImage: '/images/products/essence-black-back.png',
        images: [
            '/images/products/essence-black-front.png',
            '/images/products/essence-black-back.png',
        ],
        sizes: ['S', 'M', 'L', 'XL'],
        variants: { S: 0, M: 0, L: 0, XL: 0 },
        material: 'American Drill Premium',
        fit: 'Boxy Workshirt Fit',
        description:
            'Workshirt hitam seri Essence dengan siluet boxy khas Trust & Sons, dilengkapi dua saku dada fungsional dan grafis punggung berkarakter kuat.',
    },
    {
        id: 'tns-heritage',
        name: 'TNS Heritage',
        category: 'Workshirt',
        price: 220000,
        image: '/images/products/heritage-front.png',
        backImage: '/images/products/heritage-back.png',
        images: [
            '/images/products/heritage-front.png',
            '/images/products/heritage-back.png',
        ],
        sizes: ['M', 'L', 'XL'],
        variants: { M: 0, L: 0, XL: 0 },
        material: 'Japan Drill',
        fit: 'Relaxed Workshirt Fit',
        description:
            'Workshirt seri Heritage dengan detail garis aksen klasik dan identitas Trust & Sons pada bagian depan dan belakang. Tersedia dalam rentang ukuran M–XL.',
    },
    {
        id: 'tns-legacy-black',
        name: 'TNS Legacy #Black',
        category: 'Workshirt',
        price: 200000,
        image: '/images/products/legacy-black-front.png',
        backImage: '/images/products/legacy-black-back.png',
        images: [
            '/images/products/legacy-black-front.png',
            '/images/products/legacy-black-back.png',
        ],
        sizes: ['S', 'M', 'L', 'XL'],
        variants: { S: 0, M: 0, L: 0, XL: 0 },
        material: 'Cotton Drill',
        fit: 'Regular Boxy Fit',
        description:
            'Workshirt warna hitam seri Legacy dengan potongan rapi, dua saku dada, serta detail branding Trust & Sons yang tegas namun tetap clean.',
    },
    {
        id: 'tns-legacy-navy',
        name: 'TNS Legacy #Navy',
        category: 'Workshirt',
        price: 200000,
        image: '/images/products/legacy-navy-front.png',
        backImage: '/images/products/legacy-navy-back.png',
        images: [
            '/images/products/legacy-navy-front.png',
            '/images/products/legacy-navy-back.png',
        ],
        sizes: ['S', 'M', 'L', 'XL'],
        variants: { S: 0, M: 0, L: 0, XL: 0 },
        material: 'Cotton Drill',
        fit: 'Regular Boxy Fit',
        description:
            'Workshirt biru navy seri Legacy dengan karakter warna dalam yang mudah dipadukan untuk gaya kasual maupun streetwear harian.',
    },
];

// Size chart asli Fortis Waffle Shirt (dalam cm, toleransi 1–2 cm)
export const FORTIS_SIZE_CHART = [
    { size: 'S', chest: '52 cm', length: '64 cm', ideal: 'TB 155–165 cm / BB 45–55 kg' },
    { size: 'M', chest: '54 cm', length: '66 cm', ideal: 'TB 165–173 cm / BB 55–66 kg' },
    { size: 'L', chest: '56 cm', length: '68 cm', ideal: 'TB 172–180 cm / BB 66–78 kg' },
    { size: 'XL', chest: '58 cm', length: '70 cm', ideal: 'TB 178–186 cm / BB 78–90 kg' },
];

// Size chart sementara untuk kategori Workshirt (nanti tinggal ganti angkanya di sini)
export const SIZE_CHART = [
    { size: 'S', chest: '52 cm', length: '68 cm', ideal: 'TB 155–165 cm / BB 45–55 kg' },
    { size: 'M', chest: '55 cm', length: '70 cm', ideal: 'TB 165–173 cm / BB 55–68 kg' },
    { size: 'L', chest: '58 cm', length: '73 cm', ideal: 'TB 172–180 cm / BB 68–80 kg' },
    { size: 'XL', chest: '61 cm', length: '76 cm', ideal: 'TB 178–188 cm / BB 80–95 kg' },
];

export function getSizeChartByProduct(product) {
    const isFortis =
        product?.id === 'tns-fortis' ||
        product?.category?.toLowerCase() === 'longsleeve';

    const baseChart = isFortis ? FORTIS_SIZE_CHART : SIZE_CHART;

    // Kalau produk punya daftar ukuran khusus (misal TNS Heritage hanya M–XL), ikut disaring otomatis
    if (Array.isArray(product?.sizes) && product.sizes.length > 0) {
        return baseChart.filter((row) => product.sizes.includes(row.size));
    }

    return baseChart;
}