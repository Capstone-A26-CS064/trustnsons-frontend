import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatRupiah } from '../../utils/helpers';

export default function CartPage() {
    const { cart, updateQty, removeFromCart, totalItems, subtotal } = useCart();
    const navigate = useNavigate();

    // STATE 1: Keranjang Kosong
    if (cart.length === 0) {
        return (
            <div className="bg-white min-h-[calc(100vh-160px)] pt-44 pb-24 px-4 flex flex-col items-center justify-start text-center">
                <ShoppingBag className="w-10 h-10 text-[#090F15]" strokeWidth={1.6} />

                <h1 className="font-poppins text-2xl font-bold text-[#090F15] tracking-tight mt-4">
                    Keranjang Belanja Kosong
                </h1>

                <p className="font-poppins text-[15px] font-light text-[#090F15] mt-2">
                    Belum ada produk yang ditambahkan.
                </p>

                <Link
                    to="/katalog"
                    className="mt-5 inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#090F15] text-white text-xs font-medium hover:opacity-85 transition-opacity"
                >
                    <span>Belanja Sekarang</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                </Link>
            </div>
        );
    }

    // STATE 2: Keranjang Ada Isinya
    return (
        <div className="bg-white min-h-screen pt-32 pb-24 px-4 sm:px-6">
            <div className="max-w-[1200px] mx-auto">
                <h1 className="text-3xl sm:text-[39px] font-bold text-black">
                    Keranjang Belanja
                </h1>

                {/* Header Tabel Desktop */}
                <div className="mt-10 hidden md:grid md:grid-cols-12 items-center pb-4 border-b border-[#D3D1CE] text-[15px] font-light text-[#090F15]">
                    <div className="col-span-4">Produk</div>
                    <div className="col-span-2">Harga</div>
                    <div className="col-span-3 text-center">Jumlah</div>
                    <div className="col-span-2">Subtotal</div>
                    <div className="col-span-1" />
                </div>

                {/* Daftar Item Keranjang */}
                <div className="divide-y divide-[#D3D1CE]/60 md:divide-y-0 md:space-y-8 mt-6">
                    {cart.map((item) => (
                        <div
                            key={`${item.id}-${item.size}`}
                            className="py-5 md:py-0 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                        >
                            {/* Kolom Produk */}
                            <div className="md:col-span-4 flex items-center gap-4">
                                <Link
                                    to={`/produk/${item.id}`}
                                    className="w-[96px] h-[96px] sm:w-[103px] sm:h-[103px] rounded-xl bg-[#F5F5F4] overflow-hidden shrink-0"
                                >
                                    <img
                                        src={item.image}
                                        alt={item.name}
                                        className="w-full h-full object-cover"
                                    />
                                </Link>

                                <div className="space-y-1.5">
                                    <Link
                                        to={`/produk/${item.id}`}
                                        className="block text-[18px] font-extrabold text-[#090F15] leading-tight hover:underline"
                                    >
                                        {item.name}
                                    </Link>
                                    <p className="text-xs font-light text-[#090F15]">
                                        Ukuran: {item.size}
                                    </p>
                                    <p className="text-xs text-[#8C8E8D]">
                                        Stok tersedia: {item.maxStock}
                                    </p>
                                </div>
                            </div>

                            {/* Kolom Harga Satuan */}
                            <div className="md:col-span-2 text-base font-light text-[#090F15]">
                                <span className="md:hidden text-xs text-[#8C8E8D] mr-2">Harga:</span>
                                {formatRupiah(item.price)}
                            </div>

                            {/* Kolom Stepper Jumlah */}
                            <div className="md:col-span-3 flex items-center md:justify-center gap-7 sm:gap-9">
                                <button
                                    type="button"
                                    onClick={() => updateQty(item.id, item.size, item.qty - 1)}
                                    aria-label="Kurangi"
                                    className="w-[42px] h-[42px] rounded-full bg-[#1A1B16] text-white flex items-center justify-center hover:opacity-85 transition-opacity cursor-pointer"
                                >
                                    <Minus className="w-4 h-4" />
                                </button>

                                <span className="text-[16px] font-bold text-[#1E1E1E] min-w-[16px] text-center">
                                    {item.qty}
                                </span>

                                <button
                                    type="button"
                                    onClick={() => updateQty(item.id, item.size, item.qty + 1)}
                                    disabled={item.qty >= item.maxStock}
                                    aria-label="Tambah"
                                    className="w-[42px] h-[42px] rounded-full bg-[#1A1B16] text-white flex items-center justify-center disabled:opacity-40 hover:opacity-85 transition-opacity cursor-pointer"
                                >
                                    <Plus className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Kolom Subtotal + Hapus */}
                            <div className="md:col-span-2 flex items-center justify-between md:block">
                                <span className="text-base font-bold text-[#090F15]">
                                    {formatRupiah(item.price * item.qty)}
                                </span>

                                <button
                                    type="button"
                                    onClick={() => removeFromCart(item.id, item.size)}
                                    title="Hapus item"
                                    className="md:hidden text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Kolom Hapus Desktop */}
                            <div className="hidden md:flex md:col-span-1 justify-center">
                                <button
                                    type="button"
                                    onClick={() => removeFromCart(item.id, item.size)}
                                    title="Hapus item"
                                    className="p-2 text-neutral-500 hover:text-red-600 transition-colors cursor-pointer"
                                >
                                    <Trash2 className="w-6 h-6" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Kartu Ringkasan Kanan Bawah */}
                <div className="mt-14 flex justify-end">
                    <div className="w-full max-w-[450px] rounded-[30px] border border-[#E1E1D9] p-8 sm:p-12 space-y-6">
                        <div className="flex items-center justify-between text-base text-[#090F15]">
                            <span className="font-light">Subtotal ({totalItems} barang)</span>
                            <span className="font-medium">{formatRupiah(subtotal)}</span>
                        </div>

                        <div className="flex items-center justify-between text-base text-[#090F15]">
                            <span className="font-light">Biaya Pengiriman</span>
                            <span className="font-light text-right">Dihitung saat checkout</span>
                        </div>

                        <hr className="border-t border-black" />

                        <div>
                            <div className="flex items-center justify-between text-base font-bold text-[#090F15]">
                                <span>Total</span>
                                <span>{formatRupiah(subtotal)}</span>
                            </div>
                            <p className="text-[11px] italic text-[#B3B3B3] text-right mt-2">
                                *Belum termasuk biaya pengiriman
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => navigate('/checkout')}
                            className="w-full h-[48px] rounded-[10px] bg-[#141937] text-white text-[17px] font-bold hover:opacity-90 transition-opacity cursor-pointer"
                        >
                            Lanjut ke pemesanan
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}