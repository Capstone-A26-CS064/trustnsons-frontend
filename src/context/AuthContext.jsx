import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext();

const makeUserId = (raw) => String(raw || '').trim().toLowerCase();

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
        }
    }, [user]);

    const login = ({ identifier }) => {
        const clean = identifier.trim();
        const isPhone = /^(\+62|62|08)/.test(clean);
        setUser({
            id: makeUserId(clean),
            name: isPhone ? 'Pelanggan T&S' : clean.split('@')[0],
            email: isPhone ? '' : clean,
            phone: isPhone ? clean : '',
        });
    };

    const register = ({ name, email, phone }) => {
        const cleanEmail = email.trim();
        const cleanPhone = phone.trim();
        setUser({
            id: makeUserId(cleanEmail || cleanPhone),
            name: name.trim(),
            email: cleanEmail,
            phone: cleanPhone,
        });
    };

    const logout = () => setUser(null);

    return (
        <AuthContext.Provider value={{ user, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);