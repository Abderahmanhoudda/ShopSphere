// ShopSphere - application root
// Route map + authentication guards.
//
// Layout routes:
// - Store pages share Header/Footer (StoreLayout)
// - Admin pages use a separate self-contained AdminLayout
// Guards wait for the session restore before redirecting, so a
// hard refresh on a protected page never bounces a valid session.

import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './context/AuthContext';
import { LoadingState } from './components/States';
import Header from './components/Header';
import Footer from './components/Footer';

import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import WishlistPage from './pages/WishlistPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminProductFormPage from './pages/admin/AdminProductFormPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';

function StoreLayout() {
    return (
        <div className="app-shell">
            <a className="skip-link" href="#main">
                Skip to content
            </a>
            <Header />
            <main id="main" className="app-main">
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}

function Protected({ children }: { children: ReactNode }) {
    const { user, loading } = useAuth();
    const location = useLocation();
    if (loading) return <LoadingState label="Checking your session…" />;
    if (!user) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }
    return <>{children}</>;
}

function AdminGuard({ children }: { children: ReactNode }) {
    const { user, loading } = useAuth();
    if (loading) return <LoadingState label="Checking your session…" />;
    if (!user) return <Navigate to="/login" replace state={{ from: '/admin' }} />;
    if (user.role !== 'admin') return <Navigate to="/" replace />;
    return <>{children}</>;
}

function PublicOnly({ children }: { children: ReactNode }) {
    const { user, loading } = useAuth();
    const location = useLocation();
    if (loading) return <LoadingState label="Checking your session…" />;
    if (user) {
        const from = (location.state as { from?: string } | null)?.from;
        return <Navigate to={from || '/'} replace />;
    }
    return <>{children}</>;
}

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<StoreLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/products" element={<ProductsPage />} />
                    <Route path="/product/:slug" element={<ProductDetailPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route
                        path="/login"
                        element={
                            <PublicOnly>
                                <LoginPage />
                            </PublicOnly>
                        }
                    />
                    <Route
                        path="/register"
                        element={
                            <PublicOnly>
                                <RegisterPage />
                            </PublicOnly>
                        }
                    />
                    <Route
                        path="/checkout"
                        element={
                            <Protected>
                                <CheckoutPage />
                            </Protected>
                        }
                    />
                    <Route
                        path="/checkout/success/:orderId"
                        element={
                            <Protected>
                                <OrderConfirmationPage />
                            </Protected>
                        }
                    />
                    <Route
                        path="/wishlist"
                        element={
                            <Protected>
                                <WishlistPage />
                            </Protected>
                        }
                    />
                    <Route
                        path="/orders"
                        element={
                            <Protected>
                                <OrdersPage />
                            </Protected>
                        }
                    />
                    <Route
                        path="/orders/:id"
                        element={
                            <Protected>
                                <OrderDetailPage />
                            </Protected>
                        }
                    />
                    <Route
                        path="/profile"
                        element={
                            <Protected>
                                <ProfilePage />
                            </Protected>
                        }
                    />
                    <Route path="*" element={<NotFoundPage />} />
                </Route>

                <Route
                    path="/admin"
                    element={
                        <AdminGuard>
                            <AdminLayout />
                        </AdminGuard>
                    }
                >
                    <Route index element={<AdminDashboardPage />} />
                    <Route path="products" element={<AdminProductsPage />} />
                    <Route path="products/new" element={<AdminProductFormPage />} />
                    <Route path="products/:id/edit" element={<AdminProductFormPage />} />
                    <Route path="categories" element={<AdminCategoriesPage />} />
                    <Route path="orders" element={<AdminOrdersPage />} />
                    <Route path="orders/:id" element={<OrderDetailPage />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
