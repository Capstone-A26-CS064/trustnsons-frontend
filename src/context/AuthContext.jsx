import { createContext, useContext, useEffect, useState } from 'react';
import { setAdminToken } from '../services/api'; // sesuaikan path relatif ke api.js jika berbeda

const AuthContext = createContext();

const rawBaseUrl = (
  import.meta.env.VITE_API_URL || 'https://trustnsons-backend.vercel.app'
)
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api\/v1$/i, '');

const API_BASE_URL = `${rawBaseUrl}/api/v1`;

const makeUserId = (raw) => String(raw || '').trim().toLowerCase();

const normalizeAccount = (payload) => {
  const root = payload?.data || payload;
  const raw =
    root?.user ||
    root?.customer ||
    root?.admin ||
    root;

  if (!raw || typeof raw !== 'object') return null;

  const role = String(
    raw.role ||
    root?.role ||
    (root?.admin ? 'admin' : 'customer')
  ).toLowerCase();

  const email = raw.email || '';
  const phone = raw.phone || '';
  const username = raw.username || '';
  const name =
    raw.name ||
    username ||
    (email ? email.split('@')[0] : role === 'admin' ? 'Admin T&S' : 'Pelanggan T&S');

  return {
    id: raw.id || makeUserId(email || phone || username || name),
    name,
    username,
    email,
    phone,
    role,
  };
};

async function postAuth(endpoint, body) {
  const cleanEndpoint = `/${String(endpoint || '')
    .trim()
    .replace(/^\/+/, '')
    .replace(/^api\/v1\//i, '')}`;

  const res = await fetch(`${API_BASE_URL}${cleanEndpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new Error(data?.message || 'Autentikasi gagal. Periksa kembali data Anda.');
  }

  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('tns_customer_user');
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (!parsed) return null;
      return {
        ...parsed,
        id: parsed.id || makeUserId(parsed.email || parsed.phone || parsed.username || parsed.name),
        role: String(parsed.role || 'customer').toLowerCase(),
      };
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('tns_customer_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('tns_customer_user');
      localStorage.removeItem('tns_customer_token');
    }
  }, [user]);

  const login = async ({ identifier, password }) => {
    const clean = String(identifier || '').trim();
    const isEmail = clean.includes('@');
    const isPhone = !isEmail && /^\+?[\d\s()-]{8,20}$/.test(clean);

    let data;
    try {
      data = await postAuth('/auth/customer/login', {
        identifier: clean,
        email: isEmail ? clean : '',
        phone: isPhone ? clean.replace(/(?!^\+)[^\d]/g, '') : '',
        password,
      });
    } catch (customerErr) {
      // Jika bukan email/telepon (misal username admin) atau akun admin terpisah di /auth/login
      if (!isEmail && !isPhone) {
        data = await postAuth('/auth/login', {
          username: clean,
          password,
        });
      } else {
        throw customerErr;
      }
    }

    const token = data?.token || data?.data?.token;
    const authenticatedUser = normalizeAccount(data);

    if (!authenticatedUser) {
      throw new Error('Data akun tidak valid dari server.');
    }

    if (authenticatedUser.role === 'admin') {
      if (token) {
        setAdminToken(token);
      }
      setUser(null);
      return authenticatedUser;
    }

    if (token) {
      localStorage.setItem('tns_customer_token', token);
    }

    setUser(authenticatedUser);
    return authenticatedUser;
  };

  const register = async ({ name, email, phone, password }) => {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim();
    const cleanPhone = String(phone || '')
      .trim()
      .replace(/(?!^\+)[^\d]/g, '');

    const data = await postAuth('/auth/customer/register', {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      password,
    });

    const token = data?.token || data?.data?.token;
    if (token) {
      localStorage.setItem('tns_customer_token', token);
    }

    const registeredUser = normalizeAccount(data) || {
      id: makeUserId(cleanEmail || cleanPhone),
      name: cleanName,
      username: '',
      email: cleanEmail,
      phone: cleanPhone,
      role: 'customer',
    };

    setUser(registeredUser);
    return registeredUser;
  };

  const logout = () => {
    localStorage.removeItem('tns_customer_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);