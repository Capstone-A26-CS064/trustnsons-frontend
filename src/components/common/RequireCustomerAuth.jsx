import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function RequireCustomerAuth() {
    const { user } = useAuth();
    const location = useLocation();

    if (!user) {
        return (
            <Navigate
                to="/login"
                replace
                state={{
                    from: location.pathname,
                    notice: 'Silakan masuk terlebih dahulu untuk mengakses keranjang dan pesanan Anda.',
                }}
            />
        );
    }

    return <Outlet />;
}