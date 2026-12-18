import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { OrderProvider } from './context/OrderContext';
import { CartProvider } from './context/CartContext';
import CustomerLayout from './components/layout/CustomerLayout';
import AdminLayout from './components/layout/AdminLayout';
import RequireAdminAuth from './components/admin/RequireAdminAuth';
import RequireCustomerAuth from './components/common/RequireCustomerAuth';
import HomePage from './pages/customer/HomePage';
import CatalogPage from './pages/customer/CatalogPage';
import ProductDetailPage from './pages/customer/ProductDetailPage';
import CartPage from './pages/customer/CartPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import OrdersPage from './pages/customer/OrdersPage';
import OrderDetailPage from './pages/customer/OrderDetailPage';
import AuthPage from './pages/customer/AuthPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import DashboardPage from './pages/admin/DashboardPage';
import AdminOrdersPage from './pages/admin/OrdersPage';
import ProductsPage from './pages/admin/ProductsPage';
import HomeMediaPage from './pages/admin/HomeMediaPage';
import MockupGeneratorPage from './pages/admin/MockupGeneratorPage';

export default function App() {
  return (
    <AuthProvider>
      <OrderProvider>
        <CartProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<CustomerLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/katalog" element={<CatalogPage />} />
                <Route path="/produk/:id" element={<ProductDetailPage />} />
                <Route path="/login" element={<AuthPage />} />

                <Route element={<RequireCustomerAuth />}>
                  <Route path="/keranjang" element={<CartPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/pesanan-saya" element={<OrdersPage />} />
                  <Route path="/pesanan-saya/:id" element={<OrderDetailPage />} />
                </Route>
              </Route>

              <Route path="/admin/login" element={<AdminLoginPage />} />

              <Route
                path="/admin"
                element={
                  <RequireAdminAuth>
                    <AdminLayout />
                  </RequireAdminAuth>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="pesanan" element={<AdminOrdersPage />} />
                <Route path="produk" element={<ProductsPage />} />
                <Route path="beranda" element={<HomeMediaPage />} />
                <Route path="mockup" element={<MockupGeneratorPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </OrderProvider>
    </AuthProvider>
  );
}