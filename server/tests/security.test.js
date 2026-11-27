// Security regression tests: auth rate limiting, malformed ids,
// and the production JWT secret guard.

const {
    app, request, resetData, seedCatalog, authedUser, createUser, bearer,
} = require('./helpers');
const { resetRateLimits } = require('../src/middleware/rateLimit');

beforeEach(() => {
    resetData();
    seedCatalog();
});

afterEach(() => {
    delete process.env.RATE_LIMIT_ENABLED;
    delete process.env.RATE_LIMIT_MAX;
    resetRateLimits();
});

describe('authentication rate limiting', () => {
    test('returns 429 after the configured number of attempts per endpoint', async () => {
        process.env.RATE_LIMIT_ENABLED = 'true';
        process.env.RATE_LIMIT_MAX = '2';
        resetRateLimits();
        createUser({ email: 'rate@test.dev' });
        const body = { email: 'rate@test.dev', password: 'wrong-password' };

        expect((await request(app).post('/api/auth/login').send(body)).status).toBe(401);
        expect((await request(app).post('/api/auth/login').send(body)).status).toBe(401);
        const blocked = await request(app).post('/api/auth/login').send(body);
        expect(blocked.status).toBe(429);
        expect(blocked.body.message).toMatch(/Too many attempts/i);

        // A separate endpoint has its own budget.
        const register = await request(app)
            .post('/api/auth/register')
            .send({ name: 'Rate User', email: 'rate2@test.dev', password: 'secret123' });
        expect(register.status).toBe(201);
    });
});

describe('malformed route ids', () => {
    test('are rejected with 400 instead of leaking a 500', async () => {
        const { token } = await authedUser();
        expect((await request(app).get('/api/orders/abc').set(bearer(token))).status).toBe(400);
        expect((await request(app).delete('/api/cart/abc').set(bearer(token))).status).toBe(400);
        expect((await request(app).post('/api/wishlist').set(bearer(token)).send({ product_id: 'abc' })).status).toBe(400);

        const admin = await authedUser('security-admin@test.dev');
        require('../src/db').runSql(
            "UPDATE users SET role = 'admin' WHERE email = 'security-admin@test.dev'"
        );
        const adminToken = admin.token;
        expect((await request(app).put('/api/products/abc').set(bearer(adminToken)).send({})).status).toBe(400);
    });
});

describe('production configuration', () => {
    test('refuses to start without a strong JWT secret', () => {
        const previousEnv = process.env.NODE_ENV;
        const previousSecret = process.env.JWT_SECRET;
        try {
            process.env.NODE_ENV = 'production';
            delete process.env.JWT_SECRET;
            jest.isolateModules(() => {
                expect(() => require('../src/config')).toThrow(/JWT_SECRET/);
            });
        } finally {
            process.env.NODE_ENV = previousEnv;
            process.env.JWT_SECRET = previousSecret;
        }
    });
});
