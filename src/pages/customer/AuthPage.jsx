import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogOut, Package } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AuthPage() {
    const { user, login, register, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const redirectTo = location.state?.from || '/pesanan-saya';
    const authNotice = location.state?.notice || '';

    const [tab, setTab] = useState('login');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [identifier, setIdentifier] = useState('');
    const [loginPassword, setLoginPassword] = useState('');

    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [regPassword, setRegPassword] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');

        const cleanIdentifier = identifier.trim();
        if (!cleanIdentifier || !loginPassword.trim()) {
            setError('Mohon isi Email/WhatsApp dan Kata Sandi.');
            return;
        }

        setSubmitting(true);
        try {
            const loggedInUser = await login({
                identifier: cleanIdentifier,
                password: loginPassword,
            });
            setLoginPassword('');

            const targetRoute =
                loggedInUser?.role === 'admin'
                    ? (String(redirectTo).startsWith('/admin') ? redirectTo : '/admin')
                    : redirectTo;

            navigate(targetRoute, { replace: true });
        } catch (err) {
            setError(err?.message || 'Akun tidak ditemukan atau kata sandi salah.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setError('');

        const cleanName = fullName.trim();
        const cleanPhone = phone.trim().replace(/(?!^\+)[^\d]/g, '');
        const cleanEmail = email.trim();

        if (!cleanName || !cleanPhone || !cleanEmail) {
            setError('Mohon lengkapi semua kolom pendaftaran.');
            return;
        }
        if (regPassword.length < 8) {
            setError('Kata sandi minimal 8 karakter.');
            return;
        }

        setSubmitting(true);
        try {
            await register({
                name: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                password: regPassword,
            });
            setRegPassword('');
            navigate(redirectTo, { replace: true });
        } catch (err) {
            setError(err?.message || 'Pendaftaran gagal. Silakan coba lagi.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="relative min-h-[calc(100vh-140px)] pt-32 pb-24 px-4 flex items-center justify-center overflow-hidden bg-white">
            <img
                src="/images/shoot/bg-auth.jpg"
                alt="Trust & Sons Background"
                className="absolute inset-0 w-full h-full object-cover grayscale opacity-25 pointer-events-none"
            />
            <div className="absolute inset-0 bg-white/45 pointer-events-none" />

            <div className="relative z-10 w-full max-w-[600px] bg-white rounded-[20px] shadow-[0_10px_50px_rgba(0,0,0,0.25)] p-7 sm:p-[50px]">
                {user ? (
                    <div className="font-poppins text-center space-y-6">
                        <div className="w-16 h-16 mx-auto rounded-full bg-[#141937] text-white flex items-center justify-center text-2xl font-bold uppercase">
                            {user.name?.charAt(0) || 'U'}
                        </div>
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-medium text-black">
                                Halo, {user.name}!
                            </h1>
                            <p className="text-sm font-light text-[#8C8E8D] mt-1">
                                {user.email || user.phone}
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 pt-2">
                            <Link
                                to="/pesanan-saya"
                                className="flex-1 h-[40px] rounded-[20px] bg-[#141937] text-white text-sm font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                            >
                                <Package className="w-4 h-4" />
                                <span>Lihat Pesanan Saya</span>
                            </Link>
                            <button
                                type="button"
                                onClick={logout}
                                className="flex-1 h-[40px] rounded-[20px] border border-[#141937] text-[#141937] text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#141937]/5 transition-colors cursor-pointer"
                            >
                                <LogOut className="w-4 h-4" />
                                <span>Keluar</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-8 sm:space-y-[38px]">
                        <div className="grid grid-cols-2">
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => {
                                    setTab('login');
                                    setError('');
                                }}
                                className={`font-poppins pb-2 text-lg sm:text-[22px] text-center border-b-2 transition-colors cursor-pointer ${tab === 'login'
                                    ? 'border-black text-black font-normal'
                                    : 'border-[#E1E1D9] text-[#8C8E8D] hover:text-black'
                                    }`}
                            >
                                Masuk
                            </button>

                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => {
                                    setTab('register');
                                    setError('');
                                }}
                                className={`font-poppins pb-2 text-lg sm:text-[22px] text-center border-b-2 transition-colors cursor-pointer ${tab === 'register'
                                    ? 'border-black text-black font-normal'
                                    : 'border-[#E1E1D9] text-[#8C8E8D] hover:text-black'
                                    }`}
                            >
                                Daftar
                            </button>
                        </div>

                        {authNotice && !error && (
                            <div className="rounded-[10px] bg-[#141937]/5 border border-[#141937]/20 px-4 py-2.5 text-xs text-[#141937] font-poppins text-center">
                                {authNotice}
                            </div>
                        )}

                        {error && (
                            <div className="rounded-[10px] bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700 font-poppins">
                                {error}
                            </div>
                        )}

                        {tab === 'login' ? (
                            <form onSubmit={handleLogin} className="space-y-7">
                                <div className="font-poppins text-center space-y-2">
                                    <h1 className="text-2xl sm:text-[36px] font-medium text-black leading-tight">
                                        Selamat Datang Kembali!
                                    </h1>
                                    <p className="text-sm sm:text-[15px] font-light text-black leading-relaxed">
                                        Masuk untuk berbelanja, memantau pesanan, dan akses akun Anda.
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="font-poppins block text-[14px] font-medium text-black mb-2">
                                            Email atau No. WhatsApp
                                        </label>
                                        <input
                                            type="text"
                                            value={identifier}
                                            onChange={(e) => setIdentifier(e.target.value)}
                                            placeholder="nama@email.com atau 0812xxxx"
                                            className="font-poppins w-full h-[38px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black placeholder:text-black/50 placeholder:font-light focus:outline-none focus:border-[#141937]"
                                        />
                                    </div>

                                    <div>
                                        <label className="font-poppins block text-[14px] font-medium text-black mb-2">
                                            Kata Sandi
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                value={loginPassword}
                                                onChange={(e) => setLoginPassword(e.target.value)}
                                                placeholder="••••••••"
                                                className="font-poppins w-full h-[38px] rounded-[10px] border border-[#8C8E8D] pl-3 pr-10 text-sm text-black placeholder:text-black/60 focus:outline-none focus:border-[#141937]"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((v) => !v)}
                                                aria-label="Tampilkan sandi"
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-black/70 hover:text-black cursor-pointer"
                                            >
                                                {showPassword ? (
                                                    <Eye className="w-4 h-4" />
                                                ) : (
                                                    <EyeOff className="w-4 h-4" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="text-right">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setError('Hubungi Admin WhatsApp untuk reset kata sandi akun Anda.')
                                            }
                                            className="font-poppins text-sm font-light text-black underline cursor-pointer"
                                        >
                                            Lupa kata sandi?
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-3.5 text-center">
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="font-poppins w-full h-[38px] rounded-[20px] bg-[#141937] text-white text-[14px] font-medium hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
                                    >
                                        {submitting ? 'Memproses...' : 'Masuk'}
                                    </button>

                                    <p className="font-poppins text-sm font-light text-black">
                                        Belum punya akun?{' '}
                                        <button
                                            type="button"
                                            disabled={submitting}
                                            onClick={() => {
                                                setTab('register');
                                                setError('');
                                            }}
                                            className="underline font-normal cursor-pointer"
                                        >
                                            Daftar disini
                                        </button>
                                    </p>
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={handleRegister} className="space-y-7">
                                <div className="font-poppins text-center space-y-2">
                                    <h1 className="text-2xl sm:text-[36px] font-medium text-black leading-tight">
                                        Buat Akun Baru
                                    </h1>
                                    <p className="text-sm sm:text-[15px] font-light text-black leading-relaxed">
                                        Daftar untuk pengalaman belanja dan pelacakan pesanan yang lebih mudah.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
                                    <div>
                                        <label className="font-poppins block text-[14px] font-medium text-black mb-2">
                                            Nama Lengkap
                                        </label>
                                        <input
                                            type="text"
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            placeholder="Contoh: Budi Santoso"
                                            className="font-poppins w-full h-[38px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black placeholder:text-black/50 placeholder:font-light focus:outline-none focus:border-[#141937]"
                                        />
                                    </div>

                                    <div>
                                        <label className="font-poppins block text-[14px] font-medium text-black mb-2">
                                            No. WhatsApp
                                        </label>
                                        <input
                                            type="tel"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            placeholder="0812xxxxxxxx"
                                            className="font-poppins w-full h-[38px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black placeholder:text-black/50 placeholder:font-light focus:outline-none focus:border-[#141937]"
                                        />
                                    </div>

                                    <div>
                                        <label className="font-poppins block text-[14px] font-medium text-black mb-2">
                                            Email
                                        </label>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="nama@email.com"
                                            className="font-poppins w-full h-[38px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black placeholder:text-black/50 placeholder:font-light focus:outline-none focus:border-[#141937]"
                                        />
                                    </div>

                                    <div>
                                        <label className="font-poppins block text-[14px] font-medium text-black mb-2">
                                            Kata Sandi
                                        </label>
                                        <input
                                            type="password"
                                            value={regPassword}
                                            onChange={(e) => setRegPassword(e.target.value)}
                                            placeholder="Minimal 8 karakter"
                                            className="font-poppins w-full h-[38px] rounded-[10px] border border-[#8C8E8D] px-3 text-sm text-black placeholder:text-black/50 placeholder:font-light focus:outline-none focus:border-[#141937]"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-3.5 text-center pt-1">
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="font-poppins w-full h-[38px] rounded-[20px] bg-[#141937] text-white text-[14px] font-medium hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
                                    >
                                        {submitting ? 'Mendaftarkan...' : 'Daftar Sekarang'}
                                    </button>

                                    <p className="font-poppins text-sm font-light text-black">
                                        Sudah punya akun?{' '}
                                        <button
                                            type="button"
                                            disabled={submitting}
                                            onClick={() => {
                                                setTab('login');
                                                setError('');
                                            }}
                                            className="underline font-normal cursor-pointer"
                                        >
                                            Masuk disini
                                        </button>
                                    </p>
                                </div>
                            </form>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}