// Admin dashboard rendering: real stats, status overview, recent orders.

import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import AdminDashboardPage from './AdminDashboardPage';
import { adminUser, renderWithProviders } from '../../test/utils';

const stats = {
    revenue_cents: 9499,
    orders_count: 1,
    units_sold: 1,
    customers: 2,
    status_counts: { pending: 1 },
    low_stock: [
        {
            id: 1,
            name: 'Low Stock Item',
            slug: 'low-stock-item',
            stock: 2,
            image_url: '/products/headphones.webp',
        },
    ],
    recent_orders: [
        {
            id: 7,
            status: 'pending',
            total_cents: 9499,
            created_at: '2026-02-01 12:00:00',
            ship_name: 'Demo Buyer',
            units: 1,
        },
    ],
    top_products: [],
};

describe('AdminDashboardPage', () => {
    it('renders key figures, low-stock alerts and recent orders', async () => {
        renderWithProviders(<AdminDashboardPage />, {
            user: adminUser,
            routes: [[/GET .*\/api\/admin\/stats$/, { body: stats }]],
        });

        expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
        expect(screen.getAllByText('$94.99').length).toBeGreaterThan(0);
        expect(screen.getByText('Low Stock Item')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Order #7' })).toBeInTheDocument();
        expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);
    });
});
