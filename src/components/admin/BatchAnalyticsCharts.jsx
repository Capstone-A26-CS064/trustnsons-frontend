import { useState } from 'react';
import { formatRupiah } from '../../utils/helpers';

const DONUT_PALETTE = [
    '#141937',
    '#718495',
    '#778D70',
    '#A99F44',
    '#3C659E',
    '#8C6D62',
    '#578A56',
    '#B56576',
    '#4A5859',
    '#C9A227',
];

const BATCH_BAR_PALETTE = [
    '#141937',
    '#3C659E',
    '#718495',
    '#578A56',
    '#A99F44',
    '#6B5B95',
];

const formatCompactRupiah = (val) => {
    const n = Number(val) || 0;
    if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1)}M`;
    if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1)}jt`;
    if (n >= 1_000) return `Rp ${Math.round(n / 1_000)}rb`;
    return `Rp ${n}`;
};

const getBlueShade = (ratio) => {
    if (ratio >= 0.85) return '#141937';
    if (ratio >= 0.65) return '#274472';
    if (ratio >= 0.45) return '#41729F';
    if (ratio >= 0.25) return '#5885AF';
    return '#90B4CE';
};

const getRedShade = (pct) => {
    if (pct >= 75) return '#A60F0F';
    if (pct >= 50) return '#C93B3B';
    if (pct >= 25) return '#DE6B6B';
    if (pct > 0) return '#ECA1A1';
    return '#E1E1D9';
};

const getHeatCellStyle = (value, maxVal) => {
    if (!value || maxVal <= 0) {
        return { backgroundColor: '#F5F5F4', color: '#8C8E8D' };
    }
    const ratio = value / maxVal;
    if (ratio >= 0.8) return { backgroundColor: '#141937', color: '#FFFFFF' };
    if (ratio >= 0.6) return { backgroundColor: '#254E70', color: '#FFFFFF' };
    if (ratio >= 0.4) return { backgroundColor: '#37718E', color: '#FFFFFF' };
    if (ratio >= 0.2) return { backgroundColor: '#8EE3EF', color: '#090F15' };
    return { backgroundColor: '#D6F3F7', color: '#090F15' };
};

export function SizeDistributionChart({ data = [], selectedBatch }) {
    const maxQty = Math.max(...data.map((d) => d.quantity), 1);

    return (
        <div className="bg-white rounded-[18px] p-5 flex flex-col justify-between">
            <div className="pb-2.5 border-b border-black">
                <h3 className="font-poppins text-xs font-medium text-black">
                    Jumlah Terjual per Ukuran ({selectedBatch})
                </h3>
                <p className="text-[10.5px] text-[#8C8E8D] mt-0.5">
                    Banyaknya produk terjual dan persentasenya untuk setiap ukuran
                </p>
            </div>

            {data.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#8C8E8D]">Belum ada data ukuran.</div>
            ) : (
                <div className="pt-8 pb-2 px-2 flex items-end justify-around gap-3 min-h-[230px]">
                    {data.map((item) => {
                        const heightPct = Math.max(8, Math.round((item.quantity / maxQty) * 100));
                        const ratio = item.quantity / maxQty;
                        return (
                            <div
                                key={item.size}
                                className="flex-1 max-w-[80px] flex flex-col items-center gap-1.5"
                            >
                                <span className="font-poppins text-[10px] font-medium text-[#090F15] text-center leading-tight">
                                    {item.quantity} pcs
                                    <span className="block text-[9px] text-[#8C8E8D] font-normal">
                                        ({item.pct}%)
                                    </span>
                                </span>
                                <div className="w-full max-w-[44px] bg-[#E1E1D9]/60 rounded-t-lg h-[145px] flex items-end overflow-hidden">
                                    <div
                                        style={{
                                            height: `${heightPct}%`,
                                            backgroundColor: getBlueShade(ratio),
                                        }}
                                        className="w-full rounded-t-lg transition-all duration-300"
                                        title={`Ukuran ${item.size}: ${item.quantity} pcs (${item.pct}%)`}
                                    />
                                </div>
                                <span className="font-poppins text-xs font-semibold text-[#141937]">
                                    {item.size}
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export function UnpickedRatioChart({ data = [], selectedBatch }) {
    return (
        <div className="bg-white rounded-[18px] p-5 flex flex-col justify-between">
            <div className="pb-2.5 border-b border-black">
                <h3 className="font-poppins text-xs font-medium text-black">
                    Pesanan Belum Lunas per Ukuran ({selectedBatch})
                </h3>
                <p className="text-[10.5px] text-[#8C8E8D] mt-0.5">
                    Persentase pesanan yang masih menunggu ongkir atau pembayaran
                </p>
            </div>

            {data.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#8C8E8D]">Belum ada data status pesanan.</div>
            ) : (
                <div className="pt-8 pb-2 px-2 flex items-end justify-around gap-3 min-h-[230px]">
                    {data.map((item) => {
                        const barHeight =
                            item.pctBelumDiambil > 0
                                ? Math.max(8, Math.round(item.pctBelumDiambil))
                                : 4;
                        return (
                            <div
                                key={item.size}
                                className="flex-1 max-w-[84px] flex flex-col items-center gap-1.5"
                            >
                                <span className="font-poppins text-[10px] font-medium text-[#090F15] text-center leading-tight">
                                    {item.pctBelumDiambil}%
                                    <span className="block text-[9px] text-[#8C8E8D] font-normal">
                                        ({item.belumDiambil}/{item.totalBooking})
                                    </span>
                                </span>
                                <div className="w-full max-w-[44px] bg-[#E1E1D9]/60 rounded-t-lg h-[145px] flex items-end overflow-hidden">
                                    <div
                                        style={{
                                            height: `${barHeight}%`,
                                            backgroundColor: getRedShade(item.pctBelumDiambil),
                                        }}
                                        className="w-full rounded-t-lg transition-all duration-300"
                                        title={`Ukuran ${item.size}: ${item.pctBelumDiambil}% belum diambil (${item.belumDiambil} dari ${item.totalBooking} pcs)`}
                                    />
                                </div>
                                <span className="font-poppins text-xs font-semibold text-[#141937]">
                                    {item.size}
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export function ColorDonutChart({ data = [], totalPcs = 0, selectedBatch }) {
    const [hovered, setHovered] = useState(null);

    const radius = 64;
    const strokeWidth = 28;
    const circumference = 2 * Math.PI * radius;

    const segments = data.reduce(
        (acc, item, idx) => {
            const fraction = totalPcs > 0 ? item.quantity / totalPcs : 0;
            const dashLength = fraction * circumference;
            const dashOffset = -acc.offset * circumference;
            acc.items.push({
                ...item,
                colorHex: DONUT_PALETTE[idx % DONUT_PALETTE.length],
                dashLength,
                dashOffset,
            });
            acc.offset += fraction;
            return acc;
        },
        { offset: 0, items: [] }
    ).items;

    const activeSegment = hovered !== null ? segments[hovered] : null;

    return (
        <div className="bg-white rounded-[18px] p-5 flex flex-col justify-between">
            <div className="pb-2.5 border-b border-black">
                <h3 className="font-poppins text-xs font-medium text-black">
                    Penjualan per Warna ({selectedBatch})
                </h3>
                <p className="text-[10.5px] text-[#8C8E8D] mt-0.5">
                    Perbandingan jumlah produk terjual untuk setiap pilihan warna
                </p>
            </div>

            {segments.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#8C8E8D]">Belum ada data warna.</div>
            ) : (
                <div className="pt-5 flex flex-col sm:flex-row items-center justify-center gap-6">
                    <div className="relative w-[184px] h-[184px] shrink-0">
                        <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                            <circle
                                cx="90"
                                cy="90"
                                r={radius}
                                fill="none"
                                stroke="#E1E1D9"
                                strokeWidth={strokeWidth}
                            />
                            {segments.map((seg, idx) => (
                                <circle
                                    key={seg.color}
                                    cx="90"
                                    cy="90"
                                    r={radius}
                                    fill="none"
                                    stroke={seg.colorHex}
                                    strokeWidth={hovered === idx ? strokeWidth + 4 : strokeWidth}
                                    strokeDasharray={`${seg.dashLength} ${circumference}`}
                                    strokeDashoffset={seg.dashOffset}
                                    onMouseEnter={() => setHovered(idx)}
                                    onMouseLeave={() => setHovered(null)}
                                    className="transition-all duration-200 cursor-pointer"
                                />
                            ))}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                            <span className="font-poppins text-lg font-semibold text-[#141937] leading-none">
                                {activeSegment ? `${activeSegment.pct}%` : `${totalPcs}`}
                            </span>
                            <span className="font-poppins text-[10px] text-[#8C8E8D] mt-1 truncate max-w-[95px]">
                                {activeSegment ? activeSegment.color : 'Total Pcs'}
                            </span>
                        </div>
                    </div>

                    <div className="w-full sm:flex-1 space-y-2 max-h-[190px] overflow-y-auto pr-1">
                        {segments.map((seg, idx) => (
                            <div
                                key={seg.color}
                                onMouseEnter={() => setHovered(idx)}
                                onMouseLeave={() => setHovered(null)}
                                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-default ${
                                    hovered === idx ? 'bg-[#E1E1D9]/60' : ''
                                }`}
                            >
                                <div className="flex items-center gap-2 min-w-0">
                                    <span
                                        className="w-3 h-3 rounded-full shrink-0"
                                        style={{ backgroundColor: seg.colorHex }}
                                    />
                                    <span className="font-poppins text-[11.5px] font-medium text-[#090F15] truncate">
                                        {seg.color}
                                    </span>
                                </div>
                                <span className="font-poppins text-[11px] text-[#090F15] whitespace-nowrap">
                                    <strong>{seg.quantity}</strong> pcs{' '}
                                    <span className="text-[#8C8E8D]">({seg.pct}%)</span>
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export function SizeColorHeatmap({ heatmap, selectedBatch }) {
    const { sizes = [], colors = [], maxVal = 0, getValue } = heatmap || {};

    return (
        <div className="bg-white rounded-[18px] p-5 flex flex-col justify-between">
            <div className="pb-2.5 border-b border-black">
                <h3 className="font-poppins text-xs font-medium text-black">
                    Penjualan per Ukuran &amp; Warna ({selectedBatch})
                </h3>
                <p className="text-[10.5px] text-[#8C8E8D] mt-0.5">
                    Warna kotak lebih gelap menunjukkan jumlah terjual lebih banyak
                </p>
            </div>

            {sizes.length === 0 || colors.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#8C8E8D]">
                    Belum ada kombinasi ukuran &amp; warna.
                </div>
            ) : (
                <div className="mt-4 space-y-3">
                    <div className="overflow-x-auto">
                        <table className="w-full border-separate border-spacing-1.5 text-center">
                            <thead>
                                <tr>
                                    <th className="text-[10.5px] font-poppins font-medium text-[#8C8E8D] text-left px-2 py-1">
                                        Ukuran \ Warna
                                    </th>
                                    {colors.map((color) => (
                                        <th
                                            key={color}
                                            className="text-[10.5px] font-poppins font-semibold text-[#141937] px-2 py-1 whitespace-nowrap"
                                        >
                                            {color}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {sizes.map((size) => (
                                    <tr key={size}>
                                        <td className="font-poppins text-xs font-bold text-[#141937] text-left px-2 py-1.5">
                                            {size}
                                        </td>
                                        {colors.map((color) => {
                                            const val = getValue(size, color);
                                            const cellStyle = getHeatCellStyle(val, maxVal);
                                            return (
                                                <td
                                                    key={`${size}-${color}`}
                                                    style={cellStyle}
                                                    title={`Ukuran ${size} - Warna ${color}: ${val} pcs`}
                                                    className="font-poppins text-xs font-semibold rounded-lg py-2.5 px-3 transition-transform hover:scale-[1.03]"
                                                >
                                                    {val}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex items-center justify-end gap-2 text-[10px] text-[#8C8E8D] font-poppins">
                        <span>Rendah (0)</span>
                        <div className="flex items-center gap-0.5">
                            {['#F5F5F4', '#D6F3F7', '#8EE3EF', '#37718E', '#254E70', '#141937'].map(
                                (hex) => (
                                    <span
                                        key={hex}
                                        className="w-4 h-2.5 rounded-xs"
                                        style={{ backgroundColor: hex }}
                                    />
                                )
                            )}
                        </div>
                        <span>Tinggi ({maxVal} pcs)</span>
                    </div>
                </div>
            )}
        </div>
    );
}

export function BatchRevenueBarChart({ data = [], periodLabel = 'Batch' }) {
    const maxRev = Math.max(...data.map((d) => d.totalRevenue), 1);
    const periodLower = periodLabel.toLowerCase();

    return (
        <div className="bg-white rounded-[18px] p-5 flex flex-col justify-between">
            <div className="pb-2.5 border-b border-black">
                <h3 className="font-poppins text-xs font-medium text-black">
                    Pendapatan per {periodLabel}
                </h3>
                <p className="text-[10.5px] text-[#8C8E8D] mt-0.5">
                    Perbandingan total pendapatan di setiap {periodLower}
                </p>
            </div>

            {data.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#8C8E8D]">
                    Belum ada data {periodLower}.
                </div>
            ) : (
                <div className="pt-8 pb-2 px-2 flex items-end justify-around gap-3 min-h-[220px]">
                    {data.map((item, idx) => {
                        const itemLabel = item.label || item.batch;
                        const heightPct = Math.max(8, Math.round((item.totalRevenue / maxRev) * 100));
                        const displayLabel =
                            data.length <= 5
                                ? formatRupiah(item.totalRevenue)
                                : formatCompactRupiah(item.totalRevenue);
                        return (
                            <div
                                key={item.monthKey || itemLabel}
                                className="flex-1 max-w-[130px] flex flex-col items-center gap-1.5"
                            >
                                <span
                                    className="font-poppins text-[10px] font-medium text-[#090F15] text-center whitespace-nowrap leading-tight"
                                    title={`${formatRupiah(item.totalRevenue)} (${item.totalPcs} pcs)`}
                                >
                                    {displayLabel}
                                    <span className="block text-[9px] text-[#8C8E8D] font-normal">
                                        ({item.totalPcs} pcs)
                                    </span>
                                </span>
                                <div className="w-full max-w-[48px] bg-[#E1E1D9]/60 rounded-t-lg h-[140px] flex items-end overflow-hidden">
                                    <div
                                        style={{
                                            height: `${heightPct}%`,
                                            backgroundColor:
                                                BATCH_BAR_PALETTE[idx % BATCH_BAR_PALETTE.length],
                                        }}
                                        className="w-full rounded-t-lg transition-all duration-300"
                                        title={`${itemLabel}: ${formatRupiah(item.totalRevenue)}`}
                                    />
                                </div>
                                <span className="font-poppins text-[11px] font-medium text-[#141937] text-center truncate max-w-full">
                                    {itemLabel}
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export function BatchPcsLineChart({ data = [], periodLabel = 'Batch' }) {
    const periodLower = periodLabel.toLowerCase();

    if (data.length === 0) {
        return (
            <div className="bg-white rounded-[18px] p-5">
                <div className="pb-2.5 border-b border-black">
                    <h3 className="font-poppins text-xs font-medium text-black">
                        Jumlah Terjual per {periodLabel}
                    </h3>
                </div>
                <div className="py-12 text-center text-xs text-[#8C8E8D]">
                    Belum ada data {periodLower}.
                </div>
            </div>
        );
    }

    const width = 460;
    const height = 210;
    const padLeft = 56;
    const padRight = 38;
    const padTop = 38;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const rawMax = Math.max(...data.map((d) => d.totalPcs), 1);
    const maxPcs = rawMax <= 2 ? 2 : Math.ceil(rawMax / 2) * 2;

    const points = data.map((d, idx) => {
        const itemLabel = d.label || d.batch;
        const x =
            data.length === 1
                ? padLeft + plotW / 2
                : padLeft + (idx / (data.length - 1)) * plotW;
        const y = padTop + plotH - (d.totalPcs / maxPcs) * plotH;
        return { ...d, itemLabel, x, y };
    });

    const linePath = points
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');

    const areaPath =
        points.length > 1
            ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
            : '';

    return (
        <div className="bg-white rounded-[18px] p-5 flex flex-col justify-between">
            <div className="pb-2.5 border-b border-black">
                <h3 className="font-poppins text-xs font-medium text-black">
                    Jumlah Terjual per {periodLabel}
                </h3>
                <p className="text-[10.5px] text-[#8C8E8D] mt-0.5">
                    Perkembangan jumlah produk terjual dari {periodLower} ke {periodLower}
                </p>
            </div>

            <div className="pt-4">
                <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[210px] overflow-visible">
                    {[0, 0.5, 1].map((step) => {
                        const y = padTop + plotH * (1 - step);
                        const labelVal = Math.round(maxPcs * step);
                        return (
                            <g key={step}>
                                <line
                                    x1={padLeft}
                                    y1={y}
                                    x2={width - padRight}
                                    y2={y}
                                    stroke="#E1E1D9"
                                    strokeDasharray="4 4"
                                />
                                <text
                                    x={padLeft - 12}
                                    y={y + 4}
                                    textAnchor="end"
                                    fontSize="10"
                                    fill="#8C8E8D"
                                >
                                    {labelVal}
                                </text>
                            </g>
                        );
                    })}

                    {areaPath && <path d={areaPath} fill="#141937" fillOpacity="0.08" />}

                    {points.length > 1 && (
                        <path
                            d={linePath}
                            fill="none"
                            stroke="#141937"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    )}

                    {points.map((p) => (
                        <g key={p.monthKey || p.itemLabel}>
                            <circle
                                cx={p.x}
                                cy={p.y}
                                r="5.5"
                                fill="#141937"
                                stroke="#FFFFFF"
                                strokeWidth="2.5"
                            />
                            <text
                                x={p.x}
                                y={p.y - 14}
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight="600"
                                fill="#090F15"
                            >
                                {p.totalPcs} pcs
                            </text>
                            <text
                                x={p.x}
                                y={height - 8}
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight="500"
                                fill="#141937"
                            >
                                {p.itemLabel}
                            </text>
                        </g>
                    ))}
                </svg>
            </div>
        </div>
    );
}
