import axios from 'axios';

const TOKEN_KEY = 'tns_admin_token';

export const getAdminToken = () => localStorage.getItem(TOKEN_KEY);
export const setAdminToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearAdminToken = () => localStorage.removeItem(TOKEN_KEY);

// Cek masa berlaku di sisi browser. Keaslian token tetap diperiksa backend.
export const hasValidAdminToken = () => {
    try {
        const payload = getAdminToken().split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(payload)).exp * 1000 > Date.now();
    } catch {
        return false;
    }
};

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
    timeout: 60000,
});

api.interceptors.request.use((config) => {
    const token = getAdminToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const isLogin = error.config?.url === '/auth/login';
        if (error.response?.status === 401 && !isLogin) {
            clearAdminToken();
            // Pelanggan tidak perlu dilempar ke login admin
            if (window.location.pathname.startsWith('/admin')) {
                window.location.assign('/admin/login');
            }
        }
        return Promise.reject(error);
    }
);

export const getErrorMessage = (error) =>
    error.response?.data?.message || 'Tidak bisa terhubung ke server. Coba lagi.';
