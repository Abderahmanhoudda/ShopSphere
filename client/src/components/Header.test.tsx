// Header component tests: navigation, badges, search-to-URL flow, session state.

import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Header from './Header';
import {
    adminUser,
    makeCart,
    makeCartLine,
    makeProduct,
    renderWithProviders,
    testUser,
} from '../test/utils';

describe('Header', () => {
    it('renders brand, primary nav and the demo strip', () => {
        renderWithProviders(<Header />);
        expect(screen.getByRole('link', { name: /ShopSphere home/i })).toBeInTheDocument();
        expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Shop' })).toBeInTheDocument();
        expect(screen.getByText(/no real payments/i)).toBeInTheDocument();
    });

    it('shows the cart badge from the persisted cart', () => {
        localStorage.setItem(
            'shopsphere_cart',
            JSON.stringify(makeCart([makeCartLine(makeProduct(), 2)]))
        );
        renderWithProviders(<Header />);
        expect(screen.getByLabelText('Shopping cart, 2 items')).toBeInTheDocument();
    });

    it('shows no badge for an empty cart', () => {
        renderWithProviders(<Header />);
        expect(screen.getByLabelText('Shopping cart')).toBeInTheDocument();
        expect(screen.queryByLabelText(/Shopping cart, /)).toBeNull();
    });

    it('offers "Sign in" for guests', () => {
        renderWithProviders(<Header />);
        expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    });

    it('shows the signed-in user and an Admin link for admins', async () => {
        renderWithProviders(<Header />, { user: testUser });
        expect(await screen.findByText('Demo')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull();
    });

    it('shows the Admin nav entry only for admin users', async () => {
        renderWithProviders(<Header />, { user: adminUser });
        const nav = screen.getByRole('navigation', { name: 'Primary' });
        expect(await within(nav).findByRole('link', { name: 'Admin' })).toBeInTheDocument();
    });

    it('hides the Admin nav entry for customers', async () => {
        renderWithProviders(<Header />, { user: testUser });
        await screen.findByText('Demo');
        const nav = screen.getByRole('navigation', { name: 'Primary' });
        expect(within(nav).queryByRole('link', { name: 'Admin' })).toBeNull();
    });

    it('navigates to the catalog with the search query in the URL', async () => {
        const user = userEvent.setup();
        renderWithProviders(<Header />, { probe: true });

        await user.type(screen.getAllByRole('searchbox')[0], 'lamp');
        await user.click(screen.getAllByRole('button', { name: 'Search' })[0]);

        expect(screen.getByTestId('location')).toHaveTextContent('/products?q=lamp');
    });

    it('opens and closes the mobile drawer', async () => {
        const user = userEvent.setup();
        renderWithProviders(<Header />);

        const burger = screen.getByRole('button', { name: 'Open menu' });
        await user.click(burger);
        expect(screen.getByRole('navigation', { name: 'Mobile' })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Close menu' }));
        expect(screen.queryByRole('navigation', { name: 'Mobile' })).toBeNull();
    });

    it('signs out and returns to the home page', async () => {
        const user = userEvent.setup();
        renderWithProviders(<Header />, { user: testUser, probe: true });

        await user.click(await screen.findByRole('button', { name: 'Sign out' }));

        expect(screen.getByTestId('location')).toHaveTextContent('/');
        expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
        expect(localStorage.getItem('shopsphere_token')).toBeNull();
    });
});
