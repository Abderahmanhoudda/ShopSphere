// API client unit tests: token handling, error normalization, 401 policy.

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    ApiError,
    authApi,
    clearToken,
    errorMessage,
    getToken,
    isAuthError,
    setToken,
} from './api';

const jsonResponse = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });

afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
});

describe('token handling', () => {
    it('attaches the bearer token when one is stored', async () => {
        setToken('abc123');
        const fetchMock = vi.fn(async () => jsonResponse({ id: 1 }));
        vi.stubGlobal('fetch', fetchMock);

        await authApi.me();

        const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
        expect((init.headers as Record<string, string>).Authorization).toBe('Bearer abc123');
    });

    it('sends no Authorization header for anonymous requests', async () => {
        const fetchMock = vi.fn(async () => jsonResponse({ id: 1 }));
        vi.stubGlobal('fetch', fetchMock);

        await authApi.me();

        const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
        expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
    });
});

describe('401 handling', () => {
    it('clears the stored token when a presented token is rejected', async () => {
        setToken('expired-token');
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => jsonResponse({ message: 'Session expired' }, 401))
        );

        await expect(authApi.me()).rejects.toThrow('Session expired');
        expect(getToken()).toBeNull();
    });

    it('does not disturb session state on a failed login (no token sent)', async () => {
        // A failed login must throw but must never touch stored state.
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => jsonResponse({ message: 'Invalid credentials' }, 401))
        );

        await expect(authApi.login('x@y.z', 'wrong')).rejects.toThrow('Invalid credentials');
        expect(getToken()).toBeNull();
    });

    it('keeps the token on non-401 failures', async () => {
        setToken('valid-token');
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => jsonResponse({ message: 'Server error' }, 500))
        );

        await expect(authApi.me()).rejects.toThrow('Server error');
        expect(getToken()).toBe('valid-token');
        clearToken();
    });
});

describe('error normalization', () => {
    it('throws ApiError with the server message', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => jsonResponse({ message: 'Not enough stock' }, 409))
        );

        const error = await authApi.me().catch((e) => e);
        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(409);
        expect(errorMessage(error)).toBe('Not enough stock');
        expect(isAuthError(error)).toBe(false);
        expect(isAuthError(new ApiError('nope', 401))).toBe(true);
    });

    it('wraps network failures with status 0', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => {
                throw new TypeError('Failed to fetch');
            })
        );

        const error = await authApi.me().catch((e) => e);
        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(0);
        expect(error.message).toBe('Could not reach the server. Please try again.');
    });

    it('falls back for non-ApiError values', () => {
        expect(errorMessage(new Error('boom'), 'fallback')).toBe('fallback');
        expect(errorMessage('string', 'fallback')).toBe('fallback');
    });
});

describe('login', () => {
    it('stores the token on success', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                jsonResponse({
                    message: 'ok',
                    token: 'fresh-jwt',
                    user: { id: 1, name: 'A', email: 'a@b.c', role: 'customer' },
                })
            )
        );

        const res = await authApi.login('a@b.c', 'secret1');
        expect(res.token).toBe('fresh-jwt');
        expect(getToken()).toBe('fresh-jwt');
        clearToken();
    });
});
