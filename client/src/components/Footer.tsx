// ShopSphere - storefront footer
// Honest demo disclaimer + practical navigation. No fake social links.

import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconLock, IconStore, IconTruck } from './Icons';

export default function Footer() {
    const { user, logout } = useAuth();

    return (
        <footer className="footer">
            <div className="container footer__grid">
                <div className="footer__brand">
                    <Link to="/" className="brand brand--footer">
                        <IconStore size={20} className="brand__mark" />
                        <span className="brand__name">ShopSphere</span>
                    </Link>
                    <p className="footer__tagline">
                        A premium demo storefront built with React, TypeScript, and Express —
                        shipped as a portfolio project with a fully tested checkout flow.
                    </p>
                </div>

                <nav className="footer__col" aria-label="Shop links">
                    <h2 className="footer__heading">Shop</h2>
                    <Link to="/products">All products</Link>
                    <Link to="/products?category=electronics">Electronics</Link>
                    <Link to="/products?category=apparel">Apparel</Link>
                    <Link to="/products?category=home-living">Home &amp; Living</Link>
                    <Link to="/products?category=sports-outdoors">Sports &amp; Outdoors</Link>
                    <Link to="/products?category=accessories">Accessories</Link>
                    <Link to="/products?sort=newest">New arrivals</Link>
                </nav>

                <nav className="footer__col" aria-label="Account links">
                    <h2 className="footer__heading">Account</h2>
                    {user ? (
                        <>
                            <Link to="/profile">Your profile</Link>
                            <Link to="/orders">Order history</Link>
                            <Link to="/wishlist">Wishlist</Link>
                            {user.role === 'admin' && <Link to="/admin">Admin dashboard</Link>}
                            <button type="button" className="footer__link-button" onClick={logout}>
                                Sign out
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login">Sign in</Link>
                            <Link to="/register">Create account</Link>
                            <Link to="/orders">Order history</Link>
                            <Link to="/wishlist">Wishlist</Link>
                        </>
                    )}
                </nav>

                <div className="footer__col">
                    <h2 className="footer__heading">Good to know</h2>
                    <span className="footer__note">
                        <IconTruck size={16} /> Free shipping over $50
                    </span>
                    <span className="footer__note">
                        <IconLock size={16} /> Demo checkout — no real payments
                    </span>
                    <span className="footer__note">
                        <IconStore size={16} /> Sample catalog data
                    </span>
                </div>
            </div>

            <div className="footer__bottom">
                <div className="container footer__bottom-inner">
                    <span>© 2026 ShopSphere demo. Sample data — not a real store.</span>
                    <span>React · TypeScript · Express · SQLite</span>
                </div>
            </div>
        </footer>
    );
}
