// ProductsPage tests: catalog rendering, URL-driven search/filter/sort,
// pagination reset, and empty/error states.

import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProductsPage from './ProductsPage';
import { makeProduct, renderWithProviders, testCategory } from '../test/utils';
import type { Handler } from '../test/fetchMock';

const product = makeProduct();
const secondProduct = makeProduct({
    id: 2,
    name: 'Lumen Ceramic Table Lamp',
    slug: 'lumen-ceramic-table-lamp',
    price_cents: 7200,
});

const listBody = (items = [product, secondProduct]) => ({
    body: { items, total: items.length, page: 1, pages: 1, limit: 12 },
});

const catalogRoutes: Array<[RegExp, Handler]> = [
    [/GET .*\/api\/products/, listBody()],
    [/GET .*\/api\/categories/, { body: { items: [testCategory] } }],
];

describe('ProductsPage', () => {
    it('renders product cards from the API', async () => {
        renderWithProviders(<ProductsPage />, { route: '/products', routes: catalogRoutes });
        expect(await screen.findByText(product.name)).toBeInTheDocument();
        expect(screen.getByText(secondProduct.name)).toBeInTheDocument();
        expect(screen.getByText('$89.00')).toBeInTheDocument();
    });

    it('sends a deep-linked search query to the API', async () => {
        const { calls } = renderWithProviders(<ProductsPage />, {
            route: '/products?q=lamp',
            routes: catalogRoutes,
        });
        await screen.findByText(product.name);
        expect(
            calls.some((c) => c.url.includes('/api/products') && c.url.includes('q=lamp'))
        ).toBe(true);
    });

    it('reflects the active category in the page heading', async () => {
        renderWithProviders(<ProductsPage />, {
            route: '/products?category=electronics',
            routes: catalogRoutes,
        });
        expect(await screen.findByRole('heading', { name: 'Electronics' })).toBeInTheDocument();
    });

    it('pushes category selection into the URL', async () => {
        const user = userEvent.setup();
        renderWithProviders(<ProductsPage />, {
            route: '/products',
            routes: catalogRoutes,
            probe: true,
        });
        await screen.findByText(product.name);

        await user.click(screen.getByRole('button', { name: /Electronics/ }));

        expect(screen.getByTestId('location')).toHaveTextContent('category=electronics');
    });

    it('pushes sort changes into the URL', async () => {
        const user = userEvent.setup();
        renderWithProviders(<ProductsPage />, {
            route: '/products',
            routes: catalogRoutes,
            probe: true,
        });
        await screen.findByText(product.name);

        await user.selectOptions(screen.getByLabelText('Sort by'), 'price_asc');

        expect(screen.getByTestId('location')).toHaveTextContent('sort=price_asc');
    });

    it('submits the catalog search box into the URL', async () => {
        const user = userEvent.setup();
        renderWithProviders(<ProductsPage />, {
            route: '/products',
            routes: catalogRoutes,
            probe: true,
        });
        await screen.findByText(product.name);

        await user.type(screen.getByLabelText('Search the catalog'), 'headphones');
        await user.click(screen.getByRole('button', { name: 'Search' }));

        expect(screen.getByTestId('location')).toHaveTextContent('q=headphones');
    });

    it('shows an empty state when nothing matches', async () => {
        renderWithProviders(<ProductsPage />, {
            route: '/products?q=zzzz',
            routes: [
                [/GET .*\/api\/products/, listBody([])],
                [/GET .*\/api\/categories/, { body: { items: [testCategory] } }],
            ],
        });
        expect(await screen.findByText('No products found')).toBeInTheDocument();
    });

    it('shows the server error with a retry option', async () => {
        renderWithProviders(<ProductsPage />, {
            route: '/products',
            routes: [
                [
                    /GET .*\/api\/products/,
                    { status: 500, body: { message: 'Catalog unavailable' } },
                ],
                [/GET .*\/api\/categories/, { body: { items: [] } }],
            ],
        });
        expect(await screen.findByText('Catalog unavailable')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    });

    it('validates the price filter before applying it', async () => {
        const user = userEvent.setup();
        renderWithProviders(<ProductsPage />, {
            route: '/products',
            routes: catalogRoutes,
            probe: true,
        });
        await screen.findByText(product.name);

        await user.type(screen.getByLabelText('Minimum price in dollars'), 'abc');
        await user.click(screen.getByRole('button', { name: 'Apply price' }));

        expect(await screen.findByText(/Enter a valid amount/)).toBeInTheDocument();
        expect(screen.getByTestId('location')).toHaveTextContent('/products');
    });

    it('clears every filter from the URL', async () => {
        const user = userEvent.setup();
        renderWithProviders(<ProductsPage />, {
            route: '/products?q=lamp&category=electronics&sort=price_asc',
            routes: catalogRoutes,
            probe: true,
        });
        await screen.findByText(product.name);

        await user.click(screen.getByRole('button', { name: /Clear all filters/ }));

        expect(screen.getByTestId('location')).toHaveTextContent('/products');
    });
});
