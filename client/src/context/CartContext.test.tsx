// CartContext tests: guest persistence, stock guards, server sync & merge.

import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { makeCart, makeCartLine, makeProduct, renderWithProviders, testUser } from '../test/utils';
import type { Handler } from '../test/fetchMock';

const product = makeProduct();

function CartProbe({ stock = 24 }: { stock?: number }) {
    const { cart, addItem } = useCart();
    const [error, setError] = useState('');
    const target = makeProduct({ stock });
    return (
        <div>
            <span data-testid="count">{cart.count}</span>
            <span data-testid="subtotal">{cart.subtotal_cents}</span>
            <button
                onClick={() => {
                    setError('');
                    addItem(target, 1).catch((e: Error) => setError(e.message));
                }}
            >
                add
            </button>
            {error && <span role="alert">{error}</span>}
        </div>
    );
}

describe('CartContext (guest)', () => {
    it('hydrates from localStorage', () => {
        localStorage.setItem(
            'shopsphere_cart',
            JSON.stringify(makeCart([makeCartLine(product, 3)]))
        );
        renderWithProviders(<CartProbe />);
        expect(screen.getByTestId('count')).toHaveTextContent('3');
        expect(screen.getByTestId('subtotal')).toHaveTextContent('26700');
    });

    it('adds items locally and persists them', async () => {
        const user = userEvent.setup();
        renderWithProviders(<CartProbe />);

        await user.click(screen.getByRole('button', { name: 'add' }));

        expect(screen.getByTestId('count')).toHaveTextContent('1');
        await waitFor(() => {
            const saved = JSON.parse(localStorage.getItem('shopsphere_cart') ?? '{}');
            expect(saved.items).toHaveLength(1);
            expect(saved.items[0].product_id).toBe(product.id);
        });
    });

    it('blocks adding beyond available stock with a 409-style error', async () => {
        const user = userEvent.setup();
        renderWithProviders(<CartProbe stock={1} />);

        // The first unit is legal; the second exceeds the available stock.
        await user.click(screen.getByRole('button', { name: 'add' }));
        expect(screen.getByTestId('count')).toHaveTextContent('1');

        await user.click(screen.getByRole('button', { name: 'add' }));

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Only 1 unit(s) left in stock'
        );
        expect(screen.getByTestId('count')).toHaveTextContent('1');
    });

    it('reports out-of-stock products clearly', async () => {
        const user = userEvent.setup();
        renderWithProviders(<CartProbe stock={0} />);

        await user.click(screen.getByRole('button', { name: 'add' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('This product is out of stock');
    });
});

describe('CartContext (signed in)', () => {
    it('merges a guest cart into the server cart on sign-in', async () => {
        localStorage.setItem(
            'shopsphere_cart',
            JSON.stringify(makeCart([makeCartLine(product, 2)]))
        );
        const serverCart = makeCart([makeCartLine(product, 2)]);
        const routes: Array<[RegExp, Handler]> = [
            [/POST .*\/api\/cart$/, { body: serverCart }],
            [/GET .*\/api\/cart$/, { body: serverCart }],
        ];
        const { calls } = renderWithProviders(<CartProbe />, { user: testUser, routes });

        await waitFor(() => {
            expect(
                calls.some((c) => c.method === 'POST' && c.url.includes('/api/cart'))
            ).toBe(true);
        });
        expect(screen.getByTestId('count')).toHaveTextContent('2');
        // The server cart becomes the mirror stored for this signed-in user.
        await waitFor(() => {
            expect(JSON.parse(localStorage.getItem('shopsphere_cart') ?? '{}').count).toBe(2);
        });
    });

    it('clears the cart on sign-out so it cannot leak into the next account', async () => {
        const user = userEvent.setup();
        const serverCart = makeCart([makeCartLine(product, 2)]);
        const routes: Array<[RegExp, Handler]> = [
            [/GET .*\/api\/cart$/, { body: serverCart }],
        ];

        function SignOutProbe() {
            const { cart } = useCart();
            const { logout } = useAuth();
            return (
                <div>
                    <span data-testid="count">{cart.count}</span>
                    <button onClick={logout}>sign out</button>
                </div>
            );
        }

        renderWithProviders(<SignOutProbe />, { user: testUser, routes });
        await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('2'));

        await user.click(screen.getByRole('button', { name: 'sign out' }));

        await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('0'));
        expect(localStorage.getItem('shopsphere_cart')).toBeNull();
    });

    it('adds through the API and adopts the server response', async () => {
        const user = userEvent.setup();
        const serverCart = makeCart([makeCartLine(product, 1)]);
        const routes: Array<[RegExp, Handler]> = [
            [/POST .*\/api\/cart$/, { body: serverCart }],
            [/GET .*\/api\/cart$/, { body: { items: [], subtotal_cents: 0, count: 0 } }],
        ];
        const { calls } = renderWithProviders(<CartProbe />, { user: testUser, routes });

        await screen.findByTestId('count');
        await user.click(screen.getByRole('button', { name: 'add' }));

        await waitFor(() => {
            expect(screen.getByTestId('count')).toHaveTextContent('1');
        });
        expect(calls.some((c) => c.method === 'POST')).toBe(true);
    });

    it('propagates stock errors from the API', async () => {
        const user = userEvent.setup();
        const routes: Array<[RegExp, Handler]> = [
            [
                /POST .*\/api\/cart$/,
                { status: 409, body: { message: 'Only 2 unit(s) left in stock' } },
            ],
            [/GET .*\/api\/cart$/, { body: { items: [], subtotal_cents: 0, count: 0 } }],
        ];
        renderWithProviders(<CartProbe />, { user: testUser, routes });

        await screen.findByTestId('count');
        await user.click(screen.getByRole('button', { name: 'add' }));

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Only 2 unit(s) left in stock'
        );
        expect(screen.getByTestId('count')).toHaveTextContent('0');
    });
});
