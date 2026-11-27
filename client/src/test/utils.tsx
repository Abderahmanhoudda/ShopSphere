// Shared fixtures + provider wrapper for component tests.

import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { WishlistProvider } from '../context/WishlistContext';
import { setToken } from '../utils/api';
import { fetchMock, type FetchCall, type Handler } from './fetchMock';
import type { Cart, Category, Order, Product, User } from '../types';

export const testUser: User = {
    id: 1,
    name: 'Demo User',
    email: 'demo@shopsphere.dev',
    role: 'customer',
    created_at: '2026-01-01 09:00:00',
};

export const adminUser: User = {
    id: 2,
    name: 'Admin User',
    email: 'admin@shopsphere.dev',
    role: 'admin',
    created_at: '2026-01-01 09:00:00',
};

export const testCategory: Category = {
    id: 1,
    name: 'Electronics',
    slug: 'electronics',
    description: 'Audio, wearables, and desk tech',
    product_count: 4,
};

export function makeProduct(overrides: Partial<Product> = {}): Product {
    return {
        id: 1,
        name: 'Keystone Wireless Headphones',
        slug: 'keystone-wireless-headphones',
        brand: 'Keystone',
        description: 'Over-ear wireless headphones with active noise cancelling.',
        price_cents: 8900,
        stock: 24,
        image_url: '/products/headphones.webp',
        category_id: 1,
        category_name: 'Electronics',
        category_slug: 'electronics',
        featured: 1,
        created_at: '2026-01-02 10:00:00',
        ...overrides,
    };
}

export function makeCartLine(product: Product, quantity = 1): Cart['items'][number] {
    return {
        id: product.id,
        product_id: product.id,
        quantity,
        name: product.name,
        slug: product.slug,
        brand: product.brand,
        price_cents: product.price_cents,
        stock: product.stock,
        image_url: product.image_url,
        line_total_cents: product.price_cents * quantity,
    };
}

export function makeCart(items: Cart['items']): Cart {
    return {
        items,
        subtotal_cents: items.reduce((sum, l) => sum + l.line_total_cents, 0),
        count: items.reduce((sum, l) => sum + l.quantity, 0),
    };
}

export const emptyCart = makeCart([]);

export function makeOrder(overrides: Partial<Order> = {}): Order {
    return {
        id: 7,
        user_id: 1,
        status: 'pending',
        subtotal_cents: 8900,
        shipping_cents: 599,
        total_cents: 9499,
        ship_name: 'Demo User',
        ship_email: 'demo@shopsphere.dev',
        ship_address: '42 Sample Street',
        ship_city: 'Springfield',
        ship_postal: '12345',
        ship_country: 'USA',
        ship_phone: '',
        created_at: '2026-02-01 12:00:00',
        updated_at: '2026-02-01 12:00:00',
        ...overrides,
    };
}

/** Displays the current location so tests can assert URL-driven state. */
export function LocationProbe() {
    const location = useLocation();
    return (
        <div data-testid="location">
            {location.pathname}
            {location.search}
        </div>
    );
}

interface RenderOptions {
    /** Initial history entry for MemoryRouter */
    route?: string;
    /** Signed-in user: stores a token and mocks GET /api/auth/me */
    user?: User | null;
    /** Extra fetch routes, matched before the defaults */
    routes?: Array<[RegExp, Handler]>;
    /** Render the location probe next to the UI */
    probe?: boolean;
}

export interface TestRender extends RenderResult {
    calls: FetchCall[];
}

export function renderWithProviders(
    ui: ReactElement,
    { route = '/', user = null, routes = [], probe = false }: RenderOptions = {}
): TestRender {
    if (user) setToken('test-token');

    const tree = (
        <ToastProvider>
            <AuthProvider>
                <CartProvider>
                    <WishlistProvider>
                        <MemoryRouter initialEntries={[route]}>
                            {probe && <LocationProbe />}
                            {ui}
                        </MemoryRouter>
                    </WishlistProvider>
                </CartProvider>
            </AuthProvider>
        </ToastProvider>
    );

    // Defaults come last so a test route with the same pattern wins.
    const { calls } = fetchMock([
        ...routes,
        ...(user
            ? ([
                  [/GET .*\/api\/auth\/me$/, { body: user }],
                  [/GET .*\/api\/cart$/, { body: emptyCart }],
                  [/GET .*\/api\/wishlist$/, { body: { items: [] } }],
                  [/GET .*\/api\/addresses$/, { body: { items: [] } }],
              ] as Array<[RegExp, Handler]>)
            : []),
    ]);

    return { ...render(tree), calls };
}
