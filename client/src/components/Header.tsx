// ShopSphere - storefront header
// Sticky navigation with inline search, cart/wishlist badges, and a
// mobile drawer. Active links are marked with aria-current (UX rule).

import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import {
    IconBag,
    IconClose,
    IconHeart,
    IconLogout,
    IconMenu,
    IconSearch,
    IconStore,
    IconUser,
} from './Icons';

export default function Header() {
    const { user, logout } = useAuth();
    const { cart } = useCart();
    const { items: wishlist } = useWishlist();
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);
    const [searchValue, setSearchValue] = useState('');
    const location = useLocation();

    // Close the mobile drawer whenever the route actually changes.
    // Depending on `navigate` (a stable function) never re-runs this effect.
    useEffect(() => {
        setMenuOpen(false);
    }, [location.pathname, location.search]);

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        const q = searchValue.trim();
        navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
        setMenuOpen(false);
    };

    const navClass = ({ isActive }: { isActive: boolean }) =>
        `header__link${isActive ? ' header__link--active' : ''}`;

    // Two placements (desktop bar / mobile row) need unique field ids.
    const searchForm = (id: string) => (
        <form className="search" role="search" onSubmit={submitSearch}>
            <label className="sr-only" htmlFor={id}>
                Search products
            </label>
            <input
                id={id}
                className="search__input"
                type="search"
                placeholder="Search products…"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
            />
            <button className="search__button" type="submit" aria-label="Search">
                <IconSearch size={17} />
            </button>
        </form>
    );

    return (
        <header className="header">
            <div className="demo-strip">
                <span>Demo storefront — sample products, no real payments are ever processed.</span>
            </div>

            <div className="header__bar container">
                <button
                    type="button"
                    className="icon-button header__burger"
                    aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={menuOpen}
                    aria-controls="mobile-nav"
                    onClick={() => setMenuOpen((open) => !open)}
                >
                    {menuOpen ? <IconClose /> : <IconMenu />}
                </button>

                <Link to="/" className="brand" aria-label="ShopSphere home">
                    <IconStore size={22} className="brand__mark" />
                    <span className="brand__name">ShopSphere</span>
                </Link>

                <nav className="header__nav" aria-label="Primary">
                    <NavLink to="/" className={navClass} end>
                        Home
                    </NavLink>
                    <NavLink to="/products" className={navClass}>
                        Shop
                    </NavLink>
                    {user?.role === 'admin' && (
                        <NavLink to="/admin" className={navClass}>
                            Admin
                        </NavLink>
                    )}
                </nav>

                <div className="header__search">{searchForm('header-search')}</div>

                <div className="header__actions">
                    <Link
                        to="/wishlist"
                        className="icon-button header__action"
                        aria-label={`Wishlist${wishlist.length ? `, ${wishlist.length} items` : ''}`}
                    >
                        <IconHeart />
                        {wishlist.length > 0 && (
                            <span className="badge-count" aria-hidden="true">
                                {wishlist.length}
                            </span>
                        )}
                    </Link>

                    <Link
                        to="/cart"
                        className="icon-button header__action"
                        aria-label={`Shopping cart${cart.count ? `, ${cart.count} items` : ''}`}
                    >
                        <IconBag />
                        {cart.count > 0 && (
                            <span className="badge-count" aria-hidden="true">
                                {cart.count}
                            </span>
                        )}
                    </Link>

                    {user ? (
                        <Link
                            to="/profile"
                            className="header__account"
                            aria-label={`Your profile: ${user.name}`}
                        >
                            <IconUser size={18} />
                            <span className="header__account-name">{user.name.split(' ')[0]}</span>
                        </Link>
                    ) : (
                        <Link to="/login" className="btn btn--primary btn--small header__signin">
                            Sign in
                        </Link>
                    )}

                    {user && (
                        <button
                            type="button"
                            className="icon-button header__logout"
                            aria-label="Sign out"
                            title="Sign out"
                            onClick={() => {
                                logout();
                                navigate('/');
                            }}
                        >
                            <IconLogout />
                        </button>
                    )}
                </div>
            </div>

            <div className="header__mobile-search container">{searchForm('header-search-mobile')}</div>

            <nav
                id="mobile-nav"
                className={`mobile-nav${menuOpen ? ' mobile-nav--open' : ''}`}
                aria-label="Mobile"
                hidden={!menuOpen}
            >
                <NavLink to="/" className={navClass} end>
                    Home
                </NavLink>
                <NavLink to="/products" className={navClass}>
                    Shop
                </NavLink>
                <NavLink to="/wishlist" className={navClass}>
                    Wishlist{wishlist.length > 0 ? ` (${wishlist.length})` : ''}
                </NavLink>
                <NavLink to="/cart" className={navClass}>
                    Cart{cart.count > 0 ? ` (${cart.count})` : ''}
                </NavLink>
                {user ? (
                    <>
                        <NavLink to="/profile" className={navClass}>
                            Profile
                        </NavLink>
                        <NavLink to="/orders" className={navClass}>
                            My orders
                        </NavLink>
                        {user.role === 'admin' && (
                            <NavLink to="/admin" className={navClass}>
                                Admin
                            </NavLink>
                        )}
                        <button
                            type="button"
                            className="mobile-nav__signout"
                            onClick={() => {
                                logout();
                                navigate('/');
                            }}
                        >
                            Sign out
                        </button>
                    </>
                ) : (
                    <NavLink to="/login" className={navClass}>
                        Sign in
                    </NavLink>
                )}
            </nav>
        </header>
    );
}
