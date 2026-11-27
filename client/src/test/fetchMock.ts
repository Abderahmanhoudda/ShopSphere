// Tiny fetch router for component tests.
//
// fetchMock([[ /\/api\/products$/, { items: [...] } ], ...]) replaces
// global.fetch with a matcher that records every call so tests can
// assert on URLs, methods, and bodies.

import { vi } from 'vitest';

type Response = { status?: number; body: unknown };
export type Handler = Response | ((init?: RequestInit) => Response);
type Route = [RegExp, Handler];
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface FetchCall {
    url: string;
    method: string;
    body: unknown;
}

export function fetchMock(routes: Route[]) {
    const calls: FetchCall[] = [];

    const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = (init?.method || 'GET').toUpperCase();
        let body: unknown = null;
        if (typeof init?.body === 'string') {
            try {
                body = JSON.parse(init.body);
            } catch {
                body = init.body;
            }
        }
        calls.push({ url, method, body });

        for (const [pattern, handler] of routes) {
            // Patterns match "METHOD /path" (from match()) or plain paths.
            const haystack = `${method} ${url}`;
            if (!pattern.test(haystack) && !pattern.test(url)) continue;
            // Method-specific routes: allow the pattern to carry a method
            // prefix like /^POST \/api\/cart$/ by matching against it too.
            const spec = typeof handler === 'function' ? handler(init) : handler;
            const status = spec.status ?? 200;
            return new Response(JSON.stringify(spec.body), {
                status,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        return new Response(JSON.stringify({ message: `No mock for ${method} ${url}` }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
        });
    });

    vi.stubGlobal('fetch', fn);
    return { calls, restore: () => vi.unstubAllGlobals() };
}

/** Match a method + path in one pattern, e.g. match('POST', '/api/cart'). */
export function match(method: Method, path: string | RegExp): RegExp {
    const body = typeof path === 'string' ? path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : path.source;
    return new RegExp(`${method}\\s+.*${body}`);
}
