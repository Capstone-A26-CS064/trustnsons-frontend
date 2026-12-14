import { inferColorFromName } from './productApi';

export const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

const UNPICKED_LABELS = new Set([
    'belum diambil',
    'unpicked',
    'booked',
    'pending',
    'belum',
    'menunggu ongkir',
    'menunggu bayar',
    'waiting_payment',
]);

export const extractBatchNum = (batchName) => {
    const match = String(batchName || '').match(/(\d+)/);
    return match ? Number(match[1]) : 0;
};

export const getSizeOrderIndex = (size) => {
    const idx = SIZE_ORDER.indexOf(String(size || '').trim().toUpperCase());
    return idx === -1 ? 99 : idx;
};

const round1 = (value) => Math.round((Number(value) || 0) * 10) / 10;

export const isOrderUnpicked = (order) => {
    const statusNorm = String(order?.status || '').trim().toLowerCase();
    const rawNorm = String(order?.rawStatus || '').trim().toLowerCase();
    return UNPICKED_LABELS.has(statusNorm) || UNPICKED_LABELS.has(rawNorm);
};

export const isOrderCancelled = (order) => {
    const statusNorm = String(order?.status || '').trim().toLowerCase();
    const rawNorm = String(order?.rawStatus || '').trim().toLowerCase();
    return statusNorm === 'dibatalkan' || rawNorm === 'cancelled';
};

/**
 * Mengambil daftar variasi ukuran-warna katalog yang aktif dan memiliki stok tersedia (> 0),
 * agar variasi yang tidak laku sama sekali (0 pcs terjual) ikut terdeteksi pada analisis [BQ 2.2].
 */
export function buildCatalogVariants(products = []) {
    const variants = [];

    for (const prod of products) {
        if (!prod || prod.publishStatus === 'Arsip') continue;

        const batch = String(prod.batchName || 'Batch 1').trim() || 'Batch 1';
        const resolvedColor = inferColorFromName(prod.name, prod.color);
        if (!resolvedColor || resolvedColor.toLowerCase() === 'unknown') continue;

        for (const [rawSize, rawStock] of Object.entries(prod.variants || {})) {
            const stock = Number(rawStock) || 0;
            const size = String(rawSize || '').trim().toUpperCase();
            if (!size || stock <= 0) continue;

            variants.push({
                batch,
                size,
                color: resolvedColor,
                stock,
            });
        }
    }

    return variants;
}

/**
 * Mengubah daftar pesanan (orders) menjadi baris transaksi per item
 * mengikuti struktur Data Science (batch, size, color, quantity, unit_price, total_price, status).
 */
export function buildSalesRows(orders = [], products = []) {
    const productById = new Map();
    const productByName = new Map();

    for (const p of products) {
        if (p?.id !== undefined) productById.set(String(p.id), p);
        if (p?.name) productByName.set(String(p.name).trim().toLowerCase(), p);
    }

    const rows = [];

    for (const order of orders) {
        if (isOrderCancelled(order)) continue;

        const unpicked = isOrderUnpicked(order);
        const pickupStatus = unpicked ? 'Belum Diambil' : 'Diambil';

        for (const item of order.items || []) {
            const matchedProd =
                productById.get(String(item.id || '')) ||
                productByName.get(String(item.name || '').trim().toLowerCase());

            const rawBatch = item.batchName || matchedProd?.batchName || 'Batch 1';
            const batch = String(rawBatch).trim() || 'Batch 1';

            const inferred = inferColorFromName(
                item.name || matchedProd?.name || '',
                item.color || matchedProd?.color || ''
            );
            const color = inferred || String(item.color || matchedProd?.color || '').trim() || 'Unknown';

            const size = String(item.size || 'M').trim().toUpperCase();
            const quantity = Number(item.qty ?? item.quantity ?? 0) || 0;
            const unitPrice = Number(item.price ?? item.unit_price ?? 0) || 0;
            const totalPrice = quantity * unitPrice;

            if (quantity <= 0) continue;

            rows.push({
                orderId: order.id,
                createdAt: order.createdAt || '',
                date: order.date || '-',
                customerName: order.customer?.name || 'Pelanggan',
                source: order.source || 'Website',
                orderStatus: order.status || 'Menunggu Ongkir',
                pickupStatus,
                isUnpicked: unpicked,
                productName: item.name || matchedProd?.name || 'Produk T&S',
                batch,
                batchNum: extractBatchNum(batch),
                size,
                color,
                quantity,
                unitPrice,
                totalPrice,
            });
        }
    }

    return rows;
}

/**
 * Menghitung seluruh metrik, insight BQ 1.1 - 2.2, tren antar batch,
 * dan data tabel sesuai trustnsons-data-science/dashboard/app.py.
 */
export function computeBatchAnalytics(
    allRows,
    {
        selectedBatch = 'Semua Batch',
        selectedSizes = null,
        selectedColors = null,
        catalogVariants = [],
    } = {}
) {
    const batchesSorted = Array.from(new Set(allRows.map((r) => r.batch))).sort((a, b) => {
        const diff = extractBatchNum(a) - extractBatchNum(b);
        return diff !== 0 ? diff : a.localeCompare(b);
    });

    const activeBatchesSet = new Set(batchesSorted);
    const relevantCatalog = catalogVariants.filter((v) => activeBatchesSet.has(v.batch));

    const availableSizes = Array.from(
        new Set(
            [...allRows.map((r) => r.size), ...relevantCatalog.map((v) => v.size)].filter(Boolean)
        )
    ).sort((a, b) => getSizeOrderIndex(a) - getSizeOrderIndex(b));

    const availableColors = Array.from(
        new Set(
            [...allRows.map((r) => r.color), ...relevantCatalog.map((v) => v.color)].filter(Boolean)
        )
    ).sort((a, b) => a.localeCompare(b));

    const sizeSet = Array.isArray(selectedSizes) ? new Set(selectedSizes) : new Set(availableSizes);
    const colorSet = Array.isArray(selectedColors)
        ? new Set(selectedColors)
        : new Set(availableColors);

    const sizeColorFiltered = allRows.filter(
        (r) => sizeSet.has(r.size) && colorSet.has(r.color)
    );

    const effectiveBatch =
        selectedBatch === 'Semua Batch' || batchesSorted.includes(selectedBatch)
            ? selectedBatch
            : 'Semua Batch';

    const filteredRows =
        effectiveBatch !== 'Semua Batch'
            ? sizeColorFiltered.filter((r) => r.batch === effectiveBatch)
            : sizeColorFiltered;

    const filteredCatalog = relevantCatalog.filter(
        (v) =>
            sizeSet.has(v.size) &&
            colorSet.has(v.color) &&
            (effectiveBatch === 'Semua Batch' || v.batch === effectiveBatch)
    );

    // 1. KPI Cards + Delta Batch-over-Batch
    const totalRevenue = filteredRows.reduce((sum, r) => sum + r.totalPrice, 0);
    const totalPcs = filteredRows.reduce((sum, r) => sum + r.quantity, 0);
    const uniqueCustomers = new Set(
        filteredRows.map((r) => String(r.customerName || '').trim().toLowerCase()).filter(Boolean)
    ).size;
    const avgPrice = totalPcs > 0 ? totalRevenue / totalPcs : 0;

    let prevBatchName = null;
    let revDelta = null;
    let pcsDelta = null;

    if (effectiveBatch !== 'Semua Batch') {
        const currIdx = batchesSorted.indexOf(effectiveBatch);
        if (currIdx > 0) {
            prevBatchName = batchesSorted[currIdx - 1];
            const prevRows = sizeColorFiltered.filter((r) => r.batch === prevBatchName);
            const prevRev = prevRows.reduce((sum, r) => sum + r.totalPrice, 0);
            const prevPcs = prevRows.reduce((sum, r) => sum + r.quantity, 0);
            revDelta = totalRevenue - prevRev;
            pcsDelta = totalPcs - prevPcs;
        }
    }

    // 2. BQ 1.1 & 1.2: Distribusi Ukuran & % Belum Diambil per Ukuran
    const sizeMap = new Map();
    for (const r of filteredRows) {
        const entry = sizeMap.get(r.size) || { size: r.size, quantity: 0, belumDiambil: 0 };
        entry.quantity += r.quantity;
        if (r.isUnpicked) entry.belumDiambil += r.quantity;
        sizeMap.set(r.size, entry);
    }

    const sizeDistribution = [...sizeMap.values()]
        .map((entry) => ({
            size: entry.size,
            quantity: entry.quantity,
            pct: totalPcs > 0 ? round1((entry.quantity / totalPcs) * 100) : 0,
            totalBooking: entry.quantity,
            belumDiambil: entry.belumDiambil,
            pctBelumDiambil:
                entry.quantity > 0 ? round1((entry.belumDiambil / entry.quantity) * 100) : 0,
        }))
        .sort((a, b) => getSizeOrderIndex(a.size) - getSizeOrderIndex(b.size));

    const sizeRanked = [...sizeDistribution].sort((a, b) => b.quantity - a.quantity);
    const top1Size = sizeRanked[0] || null;
    const top2Size = sizeRanked[1] || null;
    const sizeGapPct = top1Size && top2Size ? round1(top1Size.pct - top2Size.pct) : null;

    const pickupSummary = [...sizeDistribution].sort(
        (a, b) => b.pctBelumDiambil - a.pctBelumDiambil || b.belumDiambil - a.belumDiambil
    );

    // 3. BQ 2.1: Preferensi Warna
    const colorMap = new Map();
    for (const r of filteredRows) {
        colorMap.set(r.color, (colorMap.get(r.color) || 0) + r.quantity);
    }

    const colorDistribution = [...colorMap.entries()]
        .map(([color, quantity]) => ({
            color,
            quantity,
            pct: totalPcs > 0 ? round1((quantity / totalPcs) * 100) : 0,
        }))
        .sort((a, b) => b.quantity - a.quantity);

    const validColors = colorDistribution.filter(
        (c) => String(c.color).trim().toLowerCase() !== 'unknown'
    );
    const topValidColor = validColors[0] || null;

    // 4. BQ 2.2: Kombinasi Ukuran & Warna Terendah (termasuk varian berstok > 0 yang terjual 0 pcs)
    const comboMap = new Map();
    for (const v of filteredCatalog) {
        const key = `${v.size}|||${v.color}`;
        if (!comboMap.has(key)) {
            comboMap.set(key, 0);
        }
    }
    for (const r of filteredRows) {
        if (String(r.color).trim().toLowerCase() === 'unknown') continue;
        const key = `${r.size}|||${r.color}`;
        comboMap.set(key, (comboMap.get(key) || 0) + r.quantity);
    }

    const combinations = [...comboMap.entries()]
        .map(([key, quantity]) => {
            const [size, color] = key.split('|||');
            return {
                size,
                color,
                quantity,
                pct: totalPcs > 0 ? round1((quantity / totalPcs) * 100) : 0,
            };
        })
        .sort(
            (a, b) =>
                a.quantity - b.quantity ||
                getSizeOrderIndex(a.size) - getSizeOrderIndex(b.size) ||
                a.color.localeCompare(b.color)
        );

    const minComboQty = combinations.length > 0 ? combinations[0].quantity : null;
    const maxComboQty =
        combinations.length > 0 ? combinations[combinations.length - 1].quantity : null;

    // Hanya tampilkan peringatan terendah jika minimal ada 2 kombinasi warna valid DAN nilainya tidak semuanya sama
    const hasEnoughComboVariation =
        combinations.length >= 2 && minComboQty !== null && minComboQty < maxComboQty;

    const lowestCombos = hasEnoughComboVariation
        ? combinations.filter((c) => c.quantity === minComboQty).slice(0, 5)
        : [];

    // Heatmap Ukuran vs Warna (mencakup varian terjual maupun varian berstok > 0 yang terjual 0 pcs)
    const heatSizes = Array.from(
        new Set([...filteredRows.map((r) => r.size), ...filteredCatalog.map((v) => v.size)])
    ).sort((a, b) => getSizeOrderIndex(a) - getSizeOrderIndex(b));
    const heatColors = Array.from(
        new Set([...filteredRows.map((r) => r.color), ...filteredCatalog.map((v) => v.color)])
    ).sort((a, b) => a.localeCompare(b));

    const heatLookup = new Map();
    let heatMax = 0;
    for (const r of filteredRows) {
        const key = `${r.size}|||${r.color}`;
        const nextVal = (heatLookup.get(key) || 0) + r.quantity;
        heatLookup.set(key, nextVal);
        if (nextVal > heatMax) heatMax = nextVal;
    }

    const heatmap = {
        sizes: heatSizes,
        colors: heatColors,
        maxVal: heatMax,
        getValue: (size, color) => heatLookup.get(`${size}|||${color}`) || 0,
    };

    // 5. Ringkasan Tren Antar Batch (semua batch, menghormati filter ukuran & warna)
    const batchMap = new Map();
    for (const r of sizeColorFiltered) {
        const entry = batchMap.get(r.batch) || {
            batch: r.batch,
            batchNum: r.batchNum,
            totalPcs: 0,
            totalRevenue: 0,
            buyers: new Set(),
        };
        entry.totalPcs += r.quantity;
        entry.totalRevenue += r.totalPrice;
        if (r.customerName) {
            entry.buyers.add(String(r.customerName).trim().toLowerCase());
        }
        batchMap.set(r.batch, entry);
    }

    const batchSummary = [...batchMap.values()]
        .sort((a, b) => a.batchNum - b.batchNum || a.batch.localeCompare(b.batch))
        .map(({ batch, totalPcs: pcs, totalRevenue: rev, buyers }) => ({
            batch,
            totalPcs: pcs,
            totalRevenue: rev,
            uniqueBuyers: buyers.size,
        }));

    return {
        effectiveBatch,
        batchesSorted,
        availableSizes,
        availableColors,
        filteredRows,
        kpis: {
            totalRevenue,
            totalPcs,
            uniqueCustomers,
            avgPrice,
            prevBatchName,
            revDelta,
            pcsDelta,
        },
        sizeDistribution,
        top1Size,
        top2Size,
        sizeGapPct,
        pickupSummary,
        colorDistribution,
        topValidColor,
        combinations,
        minComboQty,
        hasEnoughComboVariation,
        lowestCombos,
        heatmap,
        batchSummary,
    };
}

/**
 * Ekspor CSV yang 100% kompatibel dengan dashboard Streamlit tim Data Science (app.py).
 */
export function buildSalesCsv(rows = []) {
    const headers = [
        'batch',
        'order_code',
        'date',
        'customer_name',
        'product_name',
        'size',
        'color',
        'quantity',
        'unit_price',
        'total_price',
        'status',
    ];

    const escapeCell = (val) => {
        const str = String(val ?? '');
        if (/[",\n\r]/.test(str)) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    };

    const lines = [
        headers.join(','),
        ...rows.map((r) =>
            [
                r.batch,
                r.orderId,
                r.date,
                r.customerName,
                r.productName,
                r.size,
                r.color,
                r.quantity,
                r.unitPrice,
                r.totalPrice,
                r.pickupStatus,
            ]
                .map(escapeCell)
                .join(',')
        ),
    ];

    return lines.join('\n');
}
