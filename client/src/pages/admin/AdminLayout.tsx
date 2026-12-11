// ShopSphere - admin area shell
// Self-contained layout (own top bar + side nav) so the storefront
// design and the admin design stay intentionally distinct.

import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
    IconChart,
    IconGrid,
    IconLayers,
    IconLogout,
    IconReceipt,
    IconStore,
} from '../../components/Icons';

export default function AdminLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const navClass = ({ isActive }: { isActive: boolean }) =>
        `admin-nav__link${isActive ? ' admin-nav__link--active' : ''}`;

    return (
        <div className="admin-shell">
            <header className="admin-topbar">
                <div className="admin-topbar__left">
                    <Link to="/admin" className="brand brand--admin">
                        <IconStore size={20} className="brand__mark" />
                        <span className="brand__name">ShopSphere</span>
                        <span className="admin-role-label">Admin</span>
                    </Link>
                </div>
                <div className="admin-topbar__right">
                    <Link to="/" className="admin-topbar__store">
                        View storefront
                    </Link>
                    <span className="admin-topbar__user">{user?.name}</span>
                    <button
                        type="button"
                        className="icon-button"
                        aria-label="Sign out"
                        title="Sign out"
                        onClick={() => {
                            logout();
                            navigate('/');
                        }}
                    >
                        <IconLogout size={18} />
                    </button>
                </div>
            </header>

            <div className="admin-body">
                <nav className="admin-nav" aria-label="Admin navigation">
                    <NavLink to="/admin" end className={navClass}>
                        <IconChart size={18} /> Dashboard
                    </NavLink>
                    <NavLink to="/admin/products" className={navClass}>
                        <IconGrid size={18} /> Products
                    </NavLink>
                    <NavLink to="/admin/categories" className={navClass}>
                        <IconLayers size={18} /> Categories
                    </NavLink>
                    <NavLink to="/admin/orders" className={navClass}>
                        <IconReceipt size={18} /> Orders
                    </NavLink>
                </nav>

                <main className="admin-main">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
