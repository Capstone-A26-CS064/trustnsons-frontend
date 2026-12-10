import { Navigate } from 'react-router-dom';
import { hasValidAdminToken } from '../../utils/api';

export default function RequireAdminAuth({ children }) {
    return hasValidAdminToken() ? children : <Navigate to="/admin/login" replace />;
}
