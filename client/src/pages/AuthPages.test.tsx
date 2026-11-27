// Login + registration form tests: validation, API errors, success flow.

import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from './LoginPage';
import RegisterPage from './RegisterPage';
import { renderWithProviders, testUser } from '../test/utils';
import { getToken } from '../utils/api';
import type { Handler } from '../test/fetchMock';

describe('LoginPage', () => {
    it('validates the email field before calling the API', async () => {
        const user = userEvent.setup();
        const { calls } = renderWithProviders(<LoginPage />, { route: '/login', probe: true });

        await user.type(screen.getByLabelText('Email address'), 'not-an-email');
        await user.type(screen.getByLabelText('Password'), 'secret1');
        await user.click(screen.getByRole('button', { name: 'Sign in' }));

        expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
        expect(calls.filter((c) => c.url.includes('/api/auth/login'))).toHaveLength(0);
        expect(screen.getByTestId('location')).toHaveTextContent('/login');
    });

    it('requires a password', async () => {
        const user = userEvent.setup();
        renderWithProviders(<LoginPage />, { route: '/login' });

        await user.type(screen.getByLabelText('Email address'), 'demo@shopsphere.dev');
        await user.click(screen.getByRole('button', { name: 'Sign in' }));

        expect(await screen.findByText('Enter your password')).toBeInTheDocument();
    });

    it('surfaces server errors from a failed sign-in', async () => {
        const user = userEvent.setup();
        const routes: Array<[RegExp, Handler]> = [
            [
                /POST .*\/api\/auth\/login/,
                { status: 401, body: { message: 'Invalid credentials' } },
            ],
        ];
        renderWithProviders(<LoginPage />, { route: '/login', routes });

        await user.type(screen.getByLabelText('Email address'), 'demo@shopsphere.dev');
        await user.type(screen.getByLabelText('Password'), 'wrongpass');
        await user.click(screen.getByRole('button', { name: 'Sign in' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
        expect(getToken()).toBeNull();
    });

    it('signs in and redirects to the requested page', async () => {
        const user = userEvent.setup();
        const routes: Array<[RegExp, Handler]> = [
            [
                /POST .*\/api\/auth\/login/,
                { body: { message: 'ok', token: 'jwt-abc', user: testUser } },
            ],
        ];
        renderWithProviders(<LoginPage />, { route: '/login', routes, probe: true });

        await user.type(screen.getByLabelText('Email address'), 'demo@shopsphere.dev');
        await user.type(screen.getByLabelText('Password'), 'demo123');
        await user.click(screen.getByRole('button', { name: 'Sign in' }));

        expect(await screen.findByTestId('location')).toHaveTextContent('/');
        expect(getToken()).toBe('jwt-abc');
    });

    it('fills the demo credentials from the helper button', async () => {
        const user = userEvent.setup();
        renderWithProviders(<LoginPage />, { route: '/login' });

        await user.click(screen.getByRole('button', { name: 'Fill demo credentials' }));

        expect(screen.getByLabelText('Email address')).toHaveValue('demo@shopsphere.dev');
        expect(screen.getByLabelText('Password')).toHaveValue('demo123');
    });
});

describe('RegisterPage', () => {
    it('enforces the minimum password length', async () => {
        const user = userEvent.setup();
        const { calls } = renderWithProviders(<RegisterPage />, { route: '/register' });

        await user.type(screen.getByLabelText('Full name'), 'New Customer');
        await user.type(screen.getByLabelText('Email address'), 'new@shop.dev');
        await user.type(screen.getByLabelText('Password'), 'abc');
        await user.click(screen.getByRole('button', { name: 'Create account' }));

        expect(await screen.findByText('Password must be at least 6 characters')).toBeInTheDocument();
        expect(calls.filter((c) => c.method === 'POST')).toHaveLength(0);
    });

    it('registers, stores the token and lands on the home page', async () => {
        const user = userEvent.setup();
        const routes: Array<[RegExp, Handler]> = [
            [
                /POST .*\/api\/auth\/register/,
                { body: { message: 'ok', token: 'jwt-new', user: testUser } },
            ],
        ];
        renderWithProviders(<RegisterPage />, { route: '/register', routes, probe: true });

        await user.type(screen.getByLabelText('Full name'), 'New Customer');
        await user.type(screen.getByLabelText('Email address'), 'new@shop.dev');
        await user.type(screen.getByLabelText('Password'), 'secret123');
        await user.click(screen.getByRole('button', { name: 'Create account' }));

        expect(await screen.findByTestId('location')).toHaveTextContent('/');
        expect(getToken()).toBe('jwt-new');
    });

    it('shows a duplicate-email server error', async () => {
        const user = userEvent.setup();
        const routes: Array<[RegExp, Handler]> = [
            [
                /POST .*\/api\/auth\/register/,
                { status: 409, body: { message: 'Email already in use' } },
            ],
        ];
        renderWithProviders(<RegisterPage />, { route: '/register', routes });

        await user.type(screen.getByLabelText('Full name'), 'New Customer');
        await user.type(screen.getByLabelText('Email address'), 'taken@shop.dev');
        await user.type(screen.getByLabelText('Password'), 'secret123');
        await user.click(screen.getByRole('button', { name: 'Create account' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Email already in use');
    });
});
