import { useState } from 'react';
import { Sparkles, Loader2, RefreshCw } from 'lucide-react';
import { aiApi, getErrorMessage } from '../../utils/api';
import {
  buildSalesPayload,
  DEFAULT_BUSINESS_TZ,
} from '../../utils/salesSummary';

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

const formatPct = (val) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '-';
  const num = Number(val);
  return `${num > 0 ? '+' : ''}${num}%`;
};

const formatChannelValue = (val) => {
  if (typeof val === 'number') return formatRupiah(val);
  if (val && typeof val === 'object') {
    const parts = [];
    if (val.orders !== undefined) parts.push(`${val.orders} pesanan`);
    if (val.revenue !== undefined) parts.push(formatRupiah(val.revenue));
    return parts.length > 0 ? parts.join(' • ') : '-';
  }
  return String(val ?? '-');
};

const getFriendlySalesError = (err) => {
  const status = err?.response?.status;
  const backendMsg = getErrorMessage(err);

  if (status === 401) return 'Sesi habis, silakan login ulang.';
  if (status === 400 || status === 422) {
    return backendMsg || 'Data penjualan tidak valid.';
  }
  if (status === 429) return 'Kuota AI sedang habis, coba lagi nanti.';
  if (status === 502 || status === 503) {
    return backendMsg || 'Layanan AI bermasalah atau belum dikonfigurasi.';
  }
  if (status === 504) return 'Waktu habis, coba lagi.';
  return backendMsg || 'Gagal membuat ringkasan penjualan.';
};

export default function SalesSummaryCard({ orders = [] }) {
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState('');
  const [summaryByDate, setSummaryByDate] = useState({});

  const payloadPreview = buildSalesPayload(orders, DEFAULT_BUSINESS_TZ);
  const currentDate = payloadPreview.date;
  const todayTxCount = payloadPreview.transactions.length;
  const hasTransactionsToday = todayTxCount > 0;
  const currentResult = summaryByDate[currentDate] || null;

  const handleGenerate = async () => {
    if (status === 'loading') return;

    const payload = buildSalesPayload(orders, DEFAULT_BUSINESS_TZ);
    setErrorMsg('');

    if (!payload.transactions.length) {
      setStatus('idle');
      return;
    }

    setStatus('loading');
    try {
      const res = await aiApi.generateSalesSummary(payload);
      const aiResult = res?.data?.data?.ai_result;

      if (!aiResult) {
        throw new Error('Respons ringkasan penjualan tidak lengkap.');
      }

      setSummaryByDate((prev) => ({
        ...prev,
        [payload.date]: aiResult,
      }));
      setStatus('success');
    } catch (err) {
      setErrorMsg(getFriendlySalesError(err));
      setStatus('error');
    }
  };

  const stats = currentResult?.stats || {};
  const topProducts = Array.isArray(stats.top_products) ? stats.top_products : [];
  const byChannel =
    stats.by_channel && typeof stats.by_channel === 'object'
      ? Object.entries(stats.by_channel)
      : [];

  return (
    <div className="bg-white rounded-[20px] p-6 sm:p-7 space-y-5 border border-black/10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-poppins text-xl font-medium text-black">
            Ringkasan AI Hari Ini ({currentDate})
          </h2>
          <p className="text-xs text-[#6B7280] mt-1">
            Zona waktu {DEFAULT_BUSINESS_TZ}. Hanya menghitung pesanan lunas /
            terkonfirmasi (tidak termasuk dibatalkan).
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={status === 'loading' || !hasTransactionsToday}
          title={
            hasTransactionsToday
              ? 'Buat ringkasan penjualan hari ini dengan AI'
              : 'Belum ada pesanan lunas hari ini'
          }
          className="font-poppins px-4 py-2 rounded-full bg-[#141937] text-white text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity cursor-pointer"
        >
          {status === 'loading' ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Membuat ringkasan...</span>
            </>
          ) : currentResult ? (
            <>
              <RefreshCw className="w-4 h-4" />
              <span>Perbarui ringkasan</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Buat ringkasan hari ini</span>
            </>
          )}
        </button>
      </div>

      {!hasTransactionsToday && !currentResult && (
        <div className="rounded-2xl bg-[#F9FAFB] border border-black/10 p-4 text-sm text-[#4B5563]">
          Belum ada pesanan lunas hari ini. Ringkasan AI dapat dibuat setelah
          terdapat minimal 1 transaksi terkonfirmasi.
        </div>
      )}

      {status === 'error' && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {currentResult && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {currentResult.ai_generated ? (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                Ditulis AI {currentResult.model ? `• ${currentResult.model}` : ''}
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-900">
                Ringkasan otomatis (tanpa AI)
              </span>
            )}
          </div>

          {!currentResult.ai_generated && currentResult.note && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
              {currentResult.note}
            </div>
          )}

          {currentResult.headline && (
            <h3 className="font-poppins text-base font-medium text-black">
              {currentResult.headline}
            </h3>
          )}

          {currentResult.summary && (
            <p className="text-sm text-[#374151] leading-relaxed">
              {currentResult.summary}
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-black/10 p-3.5">
              <p className="text-xs text-[#6B7280]">Omzet</p>
              <p className="text-base font-semibold text-black mt-1">
                {formatRupiah(stats.revenue)}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-0.5">
                Vs kemarin: {formatPct(stats.revenue_change_pct)}
              </p>
            </div>
            <div className="rounded-2xl border border-black/10 p-3.5">
              <p className="text-xs text-[#6B7280]">Jumlah Pesanan</p>
              <p className="text-base font-semibold text-black mt-1">
                {Number(stats.orders || 0)}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-0.5">
                Vs kemarin: {formatPct(stats.orders_change_pct)}
              </p>
            </div>
            <div className="rounded-2xl border border-black/10 p-3.5">
              <p className="text-xs text-[#6B7280]">Barang Terjual</p>
              <p className="text-base font-semibold text-black mt-1">
                {Number(stats.items_sold || 0)}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-0.5">
                Rata-rata: {formatRupiah(stats.avg_order_value)}
              </p>
            </div>
            <div className="rounded-2xl border border-black/10 p-3.5">
              <p className="text-xs text-[#6B7280]">Jam Ramai</p>
              <p className="text-base font-semibold text-black mt-1">
                {stats.peak_hour || '-'}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-0.5">
                Tanggal: {currentResult.date || currentDate}
              </p>
            </div>
          </div>

          {Array.isArray(currentResult.highlights) &&
            currentResult.highlights.length > 0 && (
              <div>
                <p className="text-xs font-medium text-black mb-1.5">Sorotan</p>
                <ul className="list-disc pl-5 space-y-1 text-sm text-[#374151]">
                  {currentResult.highlights.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

          {Array.isArray(currentResult.recommendations) &&
            currentResult.recommendations.length > 0 && (
              <div>
                <p className="text-xs font-medium text-black mb-1.5">Saran</p>
                <ul className="list-disc pl-5 space-y-1 text-sm text-[#374151]">
                  {currentResult.recommendations.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

          {(topProducts.length > 0 || byChannel.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {topProducts.length > 0 && (
                <div className="rounded-2xl border border-black/10 p-3.5">
                  <p className="text-xs font-medium text-black mb-2">
                    Produk Terlaris
                  </p>
                  <div className="space-y-1.5 text-xs text-[#374151]">
                    {topProducts.map((tp, idx) => (
                      <div key={idx} className="flex justify-between gap-2">
                        <span className="truncate">
                          {tp.product} ({tp.qty}x)
                        </span>
                        <span className="font-medium shrink-0">
                          {formatRupiah(tp.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {byChannel.length > 0 && (
                <div className="rounded-2xl border border-black/10 p-3.5">
                  <p className="text-xs font-medium text-black mb-2">
                    Per Kanal
                  </p>
                  <div className="space-y-1.5 text-xs text-[#374151]">
                    {byChannel.map(([ch, val]) => (
                      <div key={ch} className="flex justify-between gap-2">
                        <span>{ch}</span>
                        <span className="font-medium">
                          {formatChannelValue(val)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}