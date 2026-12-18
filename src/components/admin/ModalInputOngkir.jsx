import { useEffect, useState } from 'react';
import { X, ChevronDown, Info, AlertCircle } from 'lucide-react';
import { getErrorMessage } from '../../utils/api';
import { formatRupiah } from '../../utils/helpers';
import DraggableModal from '../common/DraggableModal';

export default function ModalInputOngkir({ order, onClose, onSave }) {
    const [savingAction, setSavingAction] = useState(null);
    const [error, setError] = useState('');
    const [courier, setCourier] = useState(order?.courier || 'J&T Express');
    const [shippingCost, setShippingCost] = useState(
        order?.shippingCost !== null && order?.shippingCost !== undefined
            ? order.shippingCost
            : 15000
    );

    useEffect(() => {
        if (!order) return;
        setError('');
        setSavingAction(null);
        setCourier(
            order.courier && order.courier !== 'Menunggu Konfirmasi Admin'
                ? order.courier
                : 'J&T Express'
        );
        setShippingCost(
            order.shippingCost !== null && order.shippingCost !== undefined
                ? order.shippingCost
                : 15000
        );
    }, [order]);

    if (!order) return null;

    const saving = Boolean(savingAction);
    const items = order.items || [];
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const totalItems = items.reduce((sum, item) => sum + item.qty, 0);
    const parsedOngkir = Number(shippingCost);
    const numericOngkir = Number.isNaN(parsedOngkir) ? 0 : Math.max(0, parsedOngkir);
    const totalAkhir = subtotal + numericOngkir;

    const cleanPhone = String(order.customer?.phone || '')
        .replace(/\D/g, '')
        .replace(/^0/, '62');
    const hasValidPhone = cleanPhone.length >= 8;

    const handleSave = async (sendWa = false) => {
        if (saving) return;
        setError('');

        if (shippingCost === '' || Number.isNaN(parsedOngkir) || parsedOngkir < 0) {
            setError('Nominal ongkos kirim harus berupa angka 0 atau lebih.');
            return;
        }

        if (sendWa && !hasValidPhone) {
            setError('Nomor WhatsApp pelanggan tidak tersedia. Gunakan "Simpan Saja".');
            return;
        }

        setSavingAction(sendWa ? 'wa' : 'save');
        try {
            await onSave(order.id, {
                courier,
                shippingCost: numericOngkir,
                status: 'Menunggu Bayar',
            });

            if (sendWa && hasValidPhone) {
                const msg = encodeURIComponent(
                    `Halo ${order.customer?.name || 'Pelanggan'}, rincian pesanan *${order.id}* Trust & Sons:\n` +
                    `• Subtotal (${totalItems} item): ${formatRupiah(subtotal)}\n` +
                    `• Ongkos Kirim (${courier}): ${formatRupiah(numericOngkir)}\n` +
                    `• *Total Akhir: ${formatRupiah(totalAkhir)}*\n\n` +
                    `Silakan lakukan pembayaran agar pesanan segera kami proses.`
                );
                window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank', 'noopener,noreferrer');
            }

            onClose();
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setSavingAction(null);
        }
    };

    return (
        <DraggableModal isOpen={Boolean(order)} onClose={onClose} maxWidth="max-w-[796px]">
            <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="absolute right-6 top-6 text-[#8C8E8D] hover:text-black cursor-pointer disabled:opacity-40"
                aria-label="Tutup"
            >
                <X className="w-5 h-5" />
            </button>

            <div
                style={{ touchAction: 'none' }}
                className="pr-8 cursor-grab active:cursor-grabbing select-none"
            >
                <h2 className="font-poppins text-2xl sm:text-[32px] font-bold text-black">
                    Input Ongkos Kirim
                </h2>
            </div>

            <div className="mt-5 rounded-[15px] bg-[#E1E1D9] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-[#090F15] text-lg sm:text-[20px]">
                    <span className="font-bold">{order.id}</span>
                    <span className="font-light">•</span>
                    <span className="font-light">{order.customer?.name}</span>
                </div>
                <span className="font-poppins bg-[#A99F44] text-white text-xs sm:text-[14px] font-bold px-4 py-1 rounded-full">
                    {order.status}
                </span>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="font-poppins block text-[16px] font-medium text-black mb-2">
                        Kurir Pengiriman
                    </label>
                    <div className="relative">
                        <select
                            value={courier}
                            onChange={(e) => setCourier(e.target.value)}
                            disabled={saving}
                            className="w-full h-[40px] rounded-full border border-[#8C8E8D] px-4 pr-10 text-[15px] text-[#090F15] bg-white appearance-none focus:outline-none focus:border-[#141937] disabled:opacity-60"
                        >
                            <option value="J&T Express">J&amp;T Express</option>
                            <option value="JNE Reguler">JNE Reguler</option>
                            <option value="SiCepat">SiCepat</option>
                            <option value="AnterAja">AnterAja</option>
                            <option value="GoSend / GrabExpress">GoSend / GrabExpress</option>
                        </select>
                        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black text-white flex items-center justify-center">
                            <ChevronDown className="w-3.5 h-3.5" />
                        </span>
                    </div>
                </div>

                <div>
                    <label className="font-poppins block text-[16px] font-medium text-black mb-2">
                        Nominal Ongkos Kirim
                    </label>
                    <div className="relative flex items-center">
                        <span className="absolute left-4 text-[15px] font-light text-[#090F15]">
                            Rp
                        </span>
                        <input
                            type="number"
                            min="0"
                            step="1000"
                            value={shippingCost}
                            onChange={(e) => {
                                setShippingCost(e.target.value);
                                if (error) setError('');
                            }}
                            disabled={saving}
                            className="w-full h-[40px] rounded-full border border-[#8C8E8D] pl-10 pr-4 text-[15px] font-light text-[#090F15] focus:outline-none focus:border-[#141937] disabled:opacity-60"
                        />
                    </div>
                </div>
            </div>

            <div className="mt-6 space-y-3 text-[16px] text-[#090F15]">
                <div className="flex items-center justify-between font-light">
                    <span>Subtotal ({totalItems} item)</span>
                    <span className="font-normal">{formatRupiah(subtotal)},00</span>
                </div>

                <div className="flex items-center justify-between font-light">
                    <span>Ongkos Kirim</span>
                    <span>{formatRupiah(numericOngkir)},00</span>
                </div>

                <hr className="border-black" />

                <div className="flex items-center justify-between font-bold text-[17px]">
                    <span>Total Akhir</span>
                    <span>{formatRupiah(totalAkhir)},00</span>
                </div>
            </div>

            {error && (
                <div className="mt-4 flex items-center gap-2 rounded-[12px] bg-red-50 px-4 py-2.5 text-xs sm:text-sm text-red-700">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            <div className="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 max-w-[340px]">
                    <p className="font-poppins text-xs sm:text-[13.5px] font-light text-black flex items-start gap-1.5">
                        <Info className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                            Status pesanan akan berubah menjadi &ldquo;Menunggu Bayar&rdquo; setelah
                            ongkir disimpan.
                        </span>
                    </p>
                    {!hasValidPhone && (
                        <p className="font-poppins text-xs text-amber-700 pl-5">
                            Nomor WhatsApp pelanggan belum tercatat, jadi hanya bisa &ldquo;Simpan Saja&rdquo;.
                        </p>
                    )}
                </div>

                <div className="flex items-center justify-end gap-2.5 shrink-0">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave(false)}
                        className="font-poppins px-5 py-2.5 rounded-full border border-[#121934] text-[#121934] text-sm sm:text-[15px] font-medium hover:bg-[#121934]/5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {savingAction === 'save' ? 'Menyimpan...' : 'Simpan Saja'}
                    </button>
                    <button
                        type="button"
                        disabled={saving || !hasValidPhone}
                        title={
                            hasValidPhone
                                ? 'Simpan ongkir dan kirim rincian via WhatsApp'
                                : 'Nomor WhatsApp pelanggan tidak tersedia'
                        }
                        onClick={() => handleSave(true)}
                        className="font-poppins px-6 py-2.5 rounded-full bg-[#121934] text-white text-sm sm:text-[15px] font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {savingAction === 'wa' ? 'Menyimpan...' : 'Simpan & Kirim WA'}
                    </button>
                </div>
            </div>
        </DraggableModal>
    );
}