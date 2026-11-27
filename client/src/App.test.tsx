// Route guard tests through the real application router:
// protected customer routes, the admin-only area, and public-only pages.

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import { WishlistProvider } from './context/WishlistContext';
import { fetchMock, type Handler } from './test/fetchMock';
import {
    adminUser,
    makeCart,
    makeCartLine,
    makeOrder,
    makeProduct,
    testCategory,
    testUser,
} from './test/utils';
import { setToken } from './utils/api';

const product = makeProduct();

const statsFixture = {
    revenue_cents: 9499,
    orders_count: 1,
    units_sold: 1,
    customers: 1,
    status_counts: { pending: 1 },
    low_stock: [],
    recent_orders: [
        {
            id: 7,
            status: 'pending',
            total_cents: 9499,
            created_at: '2026-02-01 12:00:00',
            ship_name: 'Demo User',
            units: 1,
        },
    ],
    top_products: [],
};

/** Routes shared by every page in the store for these tests. */
function baseRoutes(): Array<[RegExp, Handler]> {
    return [
        [/GET .*\/api\/products/, { body: { items: [product], total: 1, page: 1, pages: 1, limit: 12 } }],
        [/GET .*\/api\/categories/, { body: { items: [testCategory] } }],
        [/GET .*\/api\/cart$/, { body: makeCart([makeCartLine(product, 1)]) }],
        [/GET .*\/api\/wishlist$/, { body: { items: [] } }],
        [/GET .*\/api\/addresses$/, { body: { items: [] } }],
        [/GET .*\/api\/orders/, { body: { items: [makeOrder()] } }],
        [/GET .*\/api\/admin\/stats$/, { body: statsFixture }],
    ];
}

function renderApp(path: string, routes: Array<[RegExp, Handler]>) {
    window.history.pushState({}, '', path);
    fetchMock(routes);
    return render(
        <ToastProvider>
            <AuthProvider>
                <CartProvider>
                    <WishlistProvider>
                        <App />
                    </WishlistProvider>
                </CartProvider>
            </AuthProvider>
        </ToastProvider>
    );
}

describe('route guards', () => {
    it('redirects guests from /checkout to the sign-in page', async () => {
        renderApp('/checkout', baseRoutes());

        expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
        expect(window.location.pathname).toBe('/login');
    });

    it('redirects guests from /admin to sign-in with a return path', async () => {
        renderApp('/admin', baseRoutes());

        expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
        expect(window.location.pathname).toBe('/login');
    });

    it('sends a signed-in customer away from /admin to the storefront', async () => {
        setToken('customer-jwt');
        const routes: Array<[RegExp, Handler]> = [
            [/GET .*\/api\/auth\/me$/, { body: testUser }],
            ...baseRoutes(),
        ];
        renderApp('/admin', routes);

        expect(
            await screen.findByRole('heading', { name: /Everyday essentials/ })
        ).toBeInTheDocument();
        expect(window.location.pathname).toBe('/');
        expect(screen.queryByRole('heading', { name: 'Dashboard' })).toBeNull();
    });

    it('lets admins into /admin and renders the dashboard', async () => {
        setToken('admin-jwt');
        const routes: Array<[RegExp, Handler]> = [
            [/GET .*\/api\/auth\/me$/, { body: adminUser }],
            ...baseRoutes(),
        ];
        renderApp('/admin', routes);

        expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
        expect(window.location.pathname).toBe('/admin');
        expect(screen.getByText('Recent orders')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Order #7' })).toBeInTheDocument();
    });

    it('bounces signed-in users away from /login to the home page', async () => {
        setToken('customer-jwt');
        const routes: Array<[RegExp, Handler]> = [
            [/GET .*\/api\/auth\/me$/, { body: testUser }],
            ...baseRoutes(),
        ];
        renderApp('/login', routes);

        expect(
            await screen.findByRole('heading', { name: /Everyday essentials/ })
        ).toBeInTheDocument();
        expect(window.location.pathname).toBe('/');
    });

    it('renders a protected order history for a signed-in customer', async () => {
        setToken('customer-jwt');
        const routes: Array<[RegExp, Handler]> = [
            [/GET .*\/api\/auth\/me$/, { body: testUser }],
            ...baseRoutes(),
        ];
        renderApp('/orders', routes);

        expect(await screen.findByRole('heading', { name: 'Your orders' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Order #7' })).toBeInTheDocument();
        expect(window.location.pathname).toBe('/orders');
    });

    it('shows the 404 page for unknown routes inside the store layout', async () => {
        renderApp('/definitely-not-a-page', baseRoutes());

        expect(await screen.findByRole('heading', { name: "We couldn't find that page" })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to home' })).toBeInTheDocument();
    });
});
