import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import Footer from '../../components/layout/Footer';
import { api, setAdminToken, getErrorMessage } from '../../utils/api';

export default function AdminLoginPage() {
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [loading, setLoading] = useState(false);
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [info, setInfo] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setInfo('');
        setLoading(true);
        try {
            const { data } = await api.post('/auth/login', { username, password });
            setAdminToken(data.data.token);
            navigate('/admin', { replace: true });
        } catch (error) {
            setInfo(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col justify-between relative bg-white overflow-hidden">
            {/* Background Foto Toko Monokrom */}
            <img
                src="/images/shoot/bg-auth.jpg"
                alt="Trust & Sons Store"
                className="absolute inset-0 w-full h-full object-cover grayscale opacity-25 pointer-events-none"
            />
            <div className="absolute inset-0 bg-white/35 pointer-events-none" />

            {/* Tombol Kembali ke Toko (Kiri Atas) */}
            <div className="relative z-10 max-w-[1440px] w-full mx-auto px-6 sm:px-[120px] pt-8 sm:pt-[64px]">
                <Link
                    to="/"
                    className="font-poppins inline-flex items-center gap-2 bg-white text-black text-[15px] font-normal px-5 py-2.5 rounded-full shadow-[0_4px_20px_rgba(0,0,0,0.25)] hover:bg-[#141937] hover:text-white transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Toko</span>
                </Link>
            </div>

            {/* Kartu Login Admin di Tengah */}
            <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
                <div className="w-full max-w-[600px] bg-white rounded-[20px] shadow-[0_10px_50px_rgba(0,0,0,0.25)] p-8 sm:p-[50px] flex flex-col items-center">
                    {/* Logo & Badge ADMIN PORTAL */}
                    <div className="flex flex-col items-center gap-2">
                        <BrandLogo variant="dark" className="h-[44px] w-auto" />
                        <span className="font-poppins bg-[#141937] text-white text-[13px] font-medium px-3.5 py-1 rounded-[20px] shadow-[0_4px_4px_rgba(0,0,0,0.25)] tracking-wide">
                            ADMIN PORTAL
                        </span>
                    </div>

                    {/* Judul & Subjudul */}
                    <div className="font-poppins text-center mt-8 space-y-2">
                        <h1 className="text-3xl sm:text-[38px] font-medium text-black leading-none">
                            Login Admin
                        </h1>
                        <p className="text-sm sm:text-[15.5px] font-light text-black">
                            Masuk untuk mengelola produk, stok, dan pesanan toko.
                        </p>
                    </div>

                    {info && (
                        <div className="w-full mt-4 rounded-[10px] bg-[#E1E1D9] px-4 py-2.5 text-xs font-poppins text-[#141937] text-center">
                            {info}
                        </div>
                    )}

                    {/* Form Login */}
                    <form onSubmit={handleSubmit} className="w-full mt-8 space-y-4">
                        <div>
                            <label className="font-poppins block text-[14.5px] font-medium text-black mb-2">
                                Username Admin
                            </label>
                            <input
                                type="text"
                                autoComplete="username"
                                required
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="admin"
                                className="font-poppins w-full h-[38px] rounded-[10px] border border-[#8C8E8D] px-3 text-[14.5px] text-black placeholder:text-black/50 placeholder:font-light focus:outline-none focus:border-[#141937]"
                            />
                        </div>

                        <div>
                            <label className="font-poppins block text-[14.5px] font-medium text-black mb-2">
                                Kata Sandi
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="font-poppins w-full h-[38px] rounded-[10px] border border-[#8C8E8D] pl-3 pr-10 text-[14.5px] text-black placeholder:text-black/80 focus:outline-none focus:border-[#141937]"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-black/70 hover:text-black cursor-pointer"
                                    aria-label="Tampilkan sandi"
                                >
                                    {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        <div className="text-right">
                            <button
                                type="button"
                                onClick={() =>
                                    setInfo('Hubungi Owner Trust & Sons untuk reset kredensial Admin.')
                                }
                                className="font-poppins text-[14.5px] font-light text-black underline cursor-pointer"
                            >
                                Lupa kata sandi?
                            </button>
                        </div>

                        <div className="pt-4 space-y-3.5 text-center">
                            <button
                                type="submit"
                                disabled={loading}
                                className="font-poppins w-full h-[38px] rounded-[20px] bg-[#141937] text-white text-[14.5px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
                            >
                                {loading ? 'Memproses...' : 'Masuk ke Dasbor'}
                            </button>

                            <p className="font-poppins text-[14.5px] font-light text-black">
                                Akses terbatas khusus pengelola operasional Trust &amp; Sons.
                            </p>
                        </div>
                    </form>
                </div>
            </main>

            {/* Footer Gelap #141937 */}
            <Footer className="relative z-10" />
        </div>
    );
}