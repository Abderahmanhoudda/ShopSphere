// Saved-address UI: loading, rendering, and creating an owned address.

import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddressManager from './AddressManager';
import { renderWithProviders, testUser } from '../test/utils';
import type { Handler } from '../test/fetchMock';
import type { Address } from '../types';

const savedAddress: Address = {
    id: 3,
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
    created_at: '2026-01-01 09:00:00',
};

describe('AddressManager', () => {
    it('loads and renders the signed-in user\'s addresses', async () => {
        renderWithProviders(<AddressManager />, {
            user: testUser,
            routes: [[/GET .*\/api\/addresses$/, { body: { items: [savedAddress] } }]],
        });

        expect(await screen.findByText('42 Sample Street')).toBeInTheDocument();
        expect(screen.getByText('Default')).toBeInTheDocument();
    });

    it('shows an empty state and creates an address', async () => {
        const user = userEvent.setup();
        let gets = 0;
        const routes: Array<[RegExp, Handler]> = [
            [
                /GET .*\/api\/addresses$/,
                () => ({ body: { items: gets++ === 0 ? [] : [savedAddress] } }),
            ],
            [/POST .*\/api\/addresses$/, { body: { ...savedAddress, id: 4 } }],
        ];
        const { calls } = renderWithProviders(<AddressManager />, { user: testUser, routes });

        expect(await screen.findByText(/No saved addresses yet/)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Add address' }));
        await user.type(screen.getByLabelText('Full name'), 'Demo User');
        await user.type(screen.getByLabelText('Street address'), '42 Sample Street');
        await user.type(screen.getByLabelText('City'), 'Springfield');
        await user.type(screen.getByLabelText('Postal code'), '12345');
        await user.type(screen.getByLabelText('Country'), 'USA');
        await user.click(screen.getByRole('button', { name: 'Save address' }));

        await screen.findByText('42 Sample Street');
        const post = calls.find((c) => c.method === 'POST' && c.url.includes('/api/addresses'));
        expect(post).toBeDefined();
        expect((post as { body: { full_name: string } }).body.full_name).toBe('Demo User');
    });
});
