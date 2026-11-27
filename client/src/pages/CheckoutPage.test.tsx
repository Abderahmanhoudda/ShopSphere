// CheckoutPage tests: demo labeling, validation, order placement.

import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CheckoutPage from './CheckoutPage';
import { makeCart, makeCartLine, makeOrder, makeProduct, renderWithProviders, testUser } from '../test/utils';
import type { Handler } from '../test/fetchMock';

const product = makeProduct();
const seededCart = makeCart([makeCartLine(product, 1)]);

function checkoutRoutes(): Array<[RegExp, Handler]> {
    return [
        [/GET .*\/api\/cart$/, { body: seededCart }],
        [/POST .*\/api\/cart$/, { body: seededCart }],
        [/POST .*\/api\/orders$/, { body: { message: 'ok', order: makeOrder() } }],
    ];
}

const fillValidAddress = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.type(screen.getByLabelText('Street address'), '42 Sample Street');
    await user.type(screen.getByLabelText('City'), 'Springfield');
    await user.type(screen.getByLabelText('Postal code'), '12345');
    await user.type(screen.getByLabelText('Country'), 'USA');
};

describe('CheckoutPage', () => {
    it('labels itself as a demo checkout with no payment collection', async () => {
        renderWithProviders(<CheckoutPage />, {
            route: '/checkout',
            user: testUser,
            routes: checkoutRoutes(),
        });
        expect(await screen.findByText('This is a demo checkout.')).toBeInTheDocument();
        expect(screen.getByText(/no payment details are collected|No card details are requested/i)).toBeInTheDocument();
    });

    it('redirects to an empty state when the cart is empty', async () => {
        renderWithProviders(<CheckoutPage />, {
            route: '/checkout',
            user: testUser,
            routes: [[/GET .*\/api\/cart$/, { body: { items: [], subtotal_cents: 0, count: 0 } }]],
        });
        expect(await screen.findByText('Your cart is empty')).toBeInTheDocument();
    });

    it('shows the order summary with the right totals', async () => {
        renderWithProviders(<CheckoutPage />, {
            route: '/checkout',
            user: testUser,
            routes: checkoutRoutes(),
        });
        expect(await screen.findByText(product.name)).toBeInTheDocument();
        // $89 subtotal + free shipping ($89 >= $50)
        expect(screen.getByRole('button', { name: /Place demo order/ })).toHaveTextContent(
            '$89.00'
        );
    });

    it('blocks submission until required fields are valid', async () => {
        const user = userEvent.setup();
        const { calls } = renderWithProviders(<CheckoutPage />, {
            route: '/checkout',
            user: testUser,
            routes: checkoutRoutes(),
        });
        await screen.findByText(product.name);

        await user.clear(screen.getByLabelText('Full name'));
        await user.click(screen.getByRole('button', { name: /Place demo order/ }));

        expect(await screen.findByText('Enter your full name')).toBeInTheDocument();
        expect(screen.getByText('Enter your street address')).toBeInTheDocument();
        expect(calls.filter((c) => c.method === 'POST' && c.url.includes('/api/orders'))).toHaveLength(0);
    });

    it('places the demo order and navigates to the confirmation', async () => {
        const user = userEvent.setup();
        const { calls } = renderWithProviders(<CheckoutPage />, {
            route: '/checkout',
            user: testUser,
            routes: checkoutRoutes(),
            probe: true,
        });
        await screen.findByText(product.name);

        await fillValidAddress(user);
        await user.click(screen.getByRole('button', { name: /Place demo order/ }));

        expect(await screen.findByTestId('location')).toHaveTextContent('/checkout/success/7');

        const orderCall = calls.find((c) => c.method === 'POST' && c.url.includes('/api/orders'));
        expect(orderCall).toBeDefined();
        const body = orderCall?.body as { shipping: Record<string, string> };
        expect(body.shipping.name).toBe('Demo User');
        expect(body.shipping.city).toBe('Springfield');
        expect(body.shipping.phone).toBe('');
    });

    it('uses a saved address when one is selected', async () => {
        const user = userEvent.setup();
        const saved = {
            id: 9,
            user_id: testUser.id,
            label: 'Home',
            full_name: 'Demo User',
            line1: '42 Sample Street',
            line2: '',
            city: 'Springfield',
            postal_code: '12345',
            country: 'USA',
            phone: '',
            is_default: 1,
        };
        const { calls } = renderWithProviders(<CheckoutPage />, {
            route: '/checkout',
            user: testUser,
            routes: [
                ...checkoutRoutes(),
                [/GET .*\/api\/addresses$/, { body: { items: [saved] } }],
            ],
        });

        const select = await screen.findByLabelText('Saved addresses');
        expect(select).toHaveValue('9');
        await user.click(screen.getByRole('button', { name: /Place demo order/ }));

        await waitFor(() => {
            const orderCall = calls.find(
                (c) => c.method === 'POST' && c.url.includes('/api/orders')
            );
            expect(orderCall).toBeDefined();
            expect((orderCall as { body: { address_id: number } }).body.address_id).toBe(9);
        });
    });

    it('surfaces a stock conflict from the server without navigating', async () => {
        const user = userEvent.setup();
        const routes = checkoutRoutes().map((route): [RegExp, Handler] =>
            route[0].source.includes('orders')
                ? [
                      /POST .*\/api\/orders$/,
                      {
                          status: 409,
                          body: { message: 'Not enough stock for "Keystone Wireless Headphones"' },
                      },
                  ]
                : route
        );
        renderWithProviders(<CheckoutPage />, {
            route: '/checkout',
            user: testUser,
            routes,
            probe: true,
        });
        await screen.findByText(product.name);

        await fillValidAddress(user);
        await user.click(screen.getByRole('button', { name: /Place demo order/ }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Not enough stock');
        expect(screen.getByTestId('location')).toHaveTextContent('/checkout');
    });
});
