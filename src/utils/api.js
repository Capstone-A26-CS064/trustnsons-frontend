import axios from 'axios';

const TOKEN_KEY = 'tns_admin_token';

export const getAdminToken = () => localStorage.getItem(TOKEN_KEY);
export const setAdminToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearAdminToken = () => localStorage.removeItem(TOKEN_KEY);

export const hasValidAdminToken = () => {
    try {
        const token = getAdminToken();
        if (!token) return false;
        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(payload)).exp * 1000 > Date.now();
    } catch {
        return false;
    }
};

const rawEnvUrl = (
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.DEV ? 'http://localhost:5000/api/v1' : '')
).trim();

const normalizedRootUrl = rawEnvUrl
    .replace(/\/+$/, '')
    .replace(/\/api\/v1$/i, '');

if (!normalizedRootUrl && !import.meta.env.DEV) {
    console.error('VITE_API_URL belum diatur untuk build produksi.');
}

const resolvedBaseUrl = normalizedRootUrl ? `${normalizedRootUrl}/api/v1` : '';

export function buildApiUrl(path) {
    const cleanPath = String(path || '')
        .trim()
        .replace(/^\/+/, '')
        .replace(/^api\/v1\//i, '');

    if (!normalizedRootUrl) {
        return `/api/v1/${cleanPath}`;
    }
    return `${normalizedRootUrl}/api/v1/${cleanPath}`;
}

export const api = axios.create({
    baseURL: resolvedBaseUrl,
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
            if (window.location.pathname.startsWith('/admin')) {
                window.location.assign('/admin/login');
            }
        }
        return Promise.reject(error);
    }
);

export const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.response?.data?.detail ||
    'Tidak bisa terhubung ke server. Coba lagi.';

// Helper pemanggilan AI melalui backend Express
export const aiApi = {
    getProviders: () => api.get('/ai/providers'),
    recommendSize: (payload) => api.post('/ai/size-recommendation', payload),
    createMockup: (formData) =>
        api.post('/ai/mockups', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 50000000,
        }),
    applyMockup: (payload) => api.post('/ai/apply-mockup', payload),
    generateSalesSummary: (payload) =>
        api.post('/ai/sales-summary', payload, { timeout: 50000000 }),
    getLogs: (limit = 20) => api.get('/ai/logs', { params: { limit } }),
};