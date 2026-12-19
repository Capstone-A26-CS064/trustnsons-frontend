import { api, hasValidAdminToken } from './api';

export const inferColorFromName = (name = '', rawColor = '') => {
    const clean = String(rawColor || '').trim();
    if (clean && clean.toLowerCase() !== 'unknown') return clean;
    const lower = String(name || '').toLowerCase();
    if (lower.includes('fortis') || lower.includes('heritage')) return 'Hitam';
    if (lower.includes('#white') || lower.includes('putih')) return 'Putih';
    if (lower.includes('#black') || lower.includes('hitam')) return 'Hitam';
    if (lower.includes('#navy') || lower.includes('navy')) return 'Navy';
    return '';
};

const fromApi = (p) => ({
    id: String(p.id),
    sku: `TNS-${String(p.id).padStart(3, '0')}`,
    name: p.name,
    batchName: p.batch_name,
    category: p.category || '',
    color: inferColorFromName(p.name, p.color),
    material: p.material || '',
    fit: p.fit || '',
    description: p.description || '',
    price: p.price,
    image: p.original_image_url || '',
    backImage: p.back_image_url || '',
    images: [p.original_image_url, p.back_image_url].filter(Boolean),
    publishStatus: p.is_active ? 'Aktif' : 'Arsip',
    sizes: p.variants.map((v) => v.size),
    variants: Object.fromEntries(p.variants.map((v) => [v.size, v.stock])),
    variantIds: Object.fromEntries(p.variants.map((v) => [v.size, v.id])),
});

const compressImage = (src) =>
    new Promise((resolve) => {
        if (!src?.startsWith('data:image/')) return resolve(src || '');
        const img = new Image();
        img.onload = () => {
            const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/webp', 0.8));
        };
        img.onerror = () => resolve(src);
        img.src = src;
    });

export const fetchProducts = async () => {
    const params = hasValidAdminToken() ? { includeInactive: true } : {};
    const { data } = await api.get('/products', { params });
    return data.data.map(fromApi);
};

export const saveProductApi = async (product, id) => {
    const body = {
        name: product.name,
        batch_name: product.batchName || 'Batch 1',
        category: product.category || '',
        color: product.color || '',
        material: product.material || '',
        fit: product.fit || '',
        description: product.description || '',
        price: product.price,
        original_image_url: await compressImage(product.image),
        back_image_url: await compressImage(product.backImage),
        is_active: product.publishStatus !== 'Arsip',
        variants: Object.entries(product.variants).map(([size, stock]) => ({ size, stock })),
    };
    if (id) await api.put(`/products/${id}`, body);
    else await api.post('/products', body);
};

export const deleteProductApi = (id) => api.delete(`/products/${id}`);

const mapBestSellersResponse = (raw = {}) => ({
    mode: raw.mode === 'manual' ? 'manual' : 'auto',
    manualProductIds: Array.isArray(raw.manual_product_ids)
        ? raw.manual_product_ids.map((id) => String(id))
        : [],
    autoSource: raw.auto_source || 'catalog_fallback',
    monthLabel: raw.month_label || '',
    products: Array.isArray(raw.products) ? raw.products.map(fromApi) : [],
    autoRanking: Array.isArray(raw.auto_ranking)
        ? raw.auto_ranking.map((r) => ({
              productId: String(r.product_id),
              productName: r.product_name || '',
              currentMonthQty: Number(r.current_month_qty) || 0,
              currentMonthRevenue: Number(r.current_month_revenue) || 0,
              totalQty: Number(r.total_qty) || 0,
              totalRevenue: Number(r.total_revenue) || 0,
              stockTotal: Number(r.stock_total) || 0,
          }))
        : [],
});

export const fetchBestSellersApi = async () => {
    const { data } = await api.get('/products/best-sellers');
    return mapBestSellersResponse(data?.data || {});
};

export const saveBestSellersConfigApi = async ({ mode, productIds = [] }) => {
    const { data } = await api.put('/products/best-sellers', {
        mode: mode === 'manual' ? 'manual' : 'auto',
        product_ids: productIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0),
    });
    try {
        localStorage.setItem('tns_best_sellers_sync', String(Date.now()));
    } catch {
        // abaikan jika storage tidak tersedia
    }
    window.dispatchEvent(new Event('tns_best_sellers_updated'));
    return mapBestSellersResponse(data?.data || {});
};
