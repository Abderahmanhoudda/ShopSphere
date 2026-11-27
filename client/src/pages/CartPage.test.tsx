// CartPage tests: empty state, guest quantity updates, removal, persistence.

import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CartPage from './CartPage';
import { makeCart, makeCartLine, makeProduct, renderWithProviders } from '../test/utils';

const product = makeProduct();

describe('CartPage', () => {
    it('shows an empty state when the cart has no items', () => {
        renderWithProviders(<CartPage />, { route: '/cart' });
        expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Start shopping' })).toBeInTheDocument();
    });

    it('renders cart lines with names, prices and totals', () => {
        localStorage.setItem(
            'shopsphere_cart',
            JSON.stringify(makeCart([makeCartLine(product, 2)]))
        );
        renderWithProviders(<CartPage />, { route: '/cart' });

        expect(screen.getByText(product.name)).toBeInTheDocument();
        expect(screen.getByTestId('line-total')).toHaveTextContent('$178.00');
        expect(screen.getByTestId('cart-subtotal')).toHaveTextContent('$178.00');
        expect(screen.getByText('Estimated total')).toBeInTheDocument();
    });

    it('increments quantity through the stepper and persists it (guest)', async () => {
        const user = userEvent.setup();
        localStorage.setItem(
            'shopsphere_cart',
            JSON.stringify(makeCart([makeCartLine(product, 1)]))
        );
        renderWithProviders(<CartPage />, { route: '/cart' });

        await user.click(screen.getByRole('button', { name: 'Increase quantity' }));

        expect(screen.getByTestId('line-total')).toHaveTextContent('$178.00');
        const saved = JSON.parse(localStorage.getItem('shopsphere_cart') ?? '{}');
        expect(saved.items[0].quantity).toBe(2);
        expect(saved.subtotal_cents).toBe(17800);
    });

    it('disables the stepper at the stock limit', () => {
        localStorage.setItem(
            'shopsphere_cart',
            JSON.stringify(makeCart([makeCartLine(product, product.stock)]))
        );
        renderWithProviders(<CartPage />, { route: '/cart' });

        expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
        expect(screen.getByText(`Max stock: ${product.stock}`)).toBeInTheDocument();
    });

    it('removes a line from the cart', async () => {
        const user = userEvent.setup();
        localStorage.setItem(
            'shopsphere_cart',
            JSON.stringify(makeCart([makeCartLine(product, 1)]))
        );
        renderWithProviders(<CartPage />, { route: '/cart' });

        await user.click(
            screen.getByRole('button', { name: `Remove ${product.name} from cart` })
        );

        expect(await screen.findByText('Your cart is empty')).toBeInTheDocument();
        expect(JSON.parse(localStorage.getItem('shopsphere_cart') ?? '{}').items).toHaveLength(0);
    });

    it('asks for confirmation before clearing the whole cart', async () => {
        const user = userEvent.setup();
        localStorage.setItem(
            'shopsphere_cart',
            JSON.stringify(makeCart([makeCartLine(product, 1)]))
        );
        renderWithProviders(<CartPage />, { route: '/cart' });

        await user.click(screen.getByRole('button', { name: /Clear cart/ }));
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
        expect(screen.getByText('Clear your cart?')).toBeInTheDocument();

        await user.click(
            within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Clear cart' })
        );

        expect(await screen.findByText('Your cart is empty')).toBeInTheDocument();
    });

    it('shows the free-shipping progress note', async () => {
        localStorage.setItem(
            'shopsphere_cart',
            JSON.stringify(makeCart([makeCartLine(product, 1)])) // $89 > $50
        );
        renderWithProviders(<CartPage />, { route: '/cart' });
        expect(await screen.findByText('You qualify for free shipping.')).toBeInTheDocument();
    });
});
