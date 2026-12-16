import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext();

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'https://trustnsons-backend.vercel.app'
).replace(/\/+$/, '');

const makeUserId = (raw) => String(raw || '').trim().toLowerCase();

const normalizeCustomer = (payload) => {
  const raw = payload?.user || payload?.customer || payload?.data?.user || payload;
  if (!raw) return null;

  const email = raw.email || '';
  const phone = raw.phone || '';
  const name = raw.name || (email ? email.split('@')[0] : 'Pelanggan T&S');

  return {
    id: raw.id || makeUserId(email || phone || name),
    name,
    email,
    phone,
    role: raw.role || 'customer',
  };
};

async function postAuth(endpoint, body) {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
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
        id: parsed.id || makeUserId(parsed.email || parsed.phone || parsed.name),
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
    const isPhone = /^(\+62|62|08)/.test(clean);

    // Sesuaikan path endpoint login customer dengan route di backend Anda
    const data = await postAuth('/api/v1/auth/customer/login', {
      identifier: clean,
      email: isPhone ? '' : clean,
      phone: isPhone ? clean : '',
      password,
    });

    const token = data?.token || data?.data?.token;
    if (token) {
      localStorage.setItem('tns_customer_token', token);
    }

    const authenticatedUser = normalizeCustomer(data);
    if (!authenticatedUser) {
      throw new Error('Data akun tidak valid dari server.');
    }

    setUser(authenticatedUser);
    return authenticatedUser;
  };

  const register = async ({ name, email, phone, password }) => {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim();
    const cleanPhone = String(phone || '').trim();

    // Sesuaikan path endpoint register customer dengan route di backend Anda
    const data = await postAuth('/api/v1/auth/customer/register', {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      password,
    });

    const token = data?.token || data?.data?.token;
    if (token) {
      localStorage.setItem('tns_customer_token', token);
    }

    const registeredUser = normalizeCustomer(data) || {
      id: makeUserId(cleanEmail || cleanPhone),
      name: cleanName,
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