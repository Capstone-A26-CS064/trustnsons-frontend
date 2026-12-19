/**
 * Utilitas ekspor CSV dari baris transaksi terfilter yang dikembalikan
 * oleh API Dashboard Data Science (`GET /api/v1/orders/dashboard`).
 *
 * Nama kolom mengikuti kontrak skema pada `trustnsons-data-science/README.md`.
 */
export function buildSalesCsv(rows = []) {
    const headers = [
        'order_id',
        'batch',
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
                r.orderId,
                r.batch,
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
