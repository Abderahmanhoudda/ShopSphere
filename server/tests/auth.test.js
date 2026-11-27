// Authentication: registration, login, session handling, profile update.

const {
    app, request, resetData, createUser, seedCatalog, bearer, closeDb,
} = require('./helpers');

beforeEach(() => {
    resetData();
    seedCatalog();
});

afterAll(() => {
    closeDb();
});

describe('POST /api/auth/register', () => {
    test('creates an account and returns a usable token', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({ name: 'New User', email: 'New@Example.COM', password: 'secret123' });

        expect(res.status).toBe(201);
        expect(res.body.token).toBeTruthy();
        expect(res.body.user).toEqual(
            expect.objectContaining({ name: 'New User', email: 'new@example.com', role: 'customer' })
        );
        // The password hash must never leave the server.
        expect(res.body.user).not.toHaveProperty('password');

        const me = await request(app).get('/api/auth/me').set(bearer(res.body.token));
        expect(me.status).toBe(200);
        expect(me.body.email).toBe('new@example.com');
    });

    test('rejects missing fields', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({ name: 'Valid Name' });
        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/email/i);
    });

    test('a concurrent duplicate registration returns 409 instead of 500', async () => {
        const payload = {
            name: 'Concurrent User',
            email: 'race@test.dev',
            password: 'secret123',
        };
        const results = await Promise.all([
            request(app).post('/api/auth/register').send(payload),
            request(app).post('/api/auth/register').send(payload),
        ]);
        expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
    });

    test('rejects an invalid email', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({ name: 'Valid Name', email: 'not-an-email', password: 'secret123' });
        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/valid email/i);
    });

    test('rejects a short password', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({ name: 'Valid Name', email: 'ok@test.dev', password: 'abc' });
        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/6 characters/i);
    });

    test('rejects a duplicate email with 409', async () => {
        createUser({ email: 'taken@test.dev' });
        const res = await request(app)
            .post('/api/auth/register')
            .send({ name: 'Copycat', email: 'taken@test.dev', password: 'secret123' });
        expect(res.status).toBe(409);
        expect(res.body.message).toMatch(/already exists/i);
    });
});

describe('POST /api/auth/login', () => {
    test('returns a token for valid credentials', async () => {
        createUser({ email: 'login@test.dev', password: 'password123' });
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'login@test.dev', password: 'password123' });
        expect(res.status).toBe(200);
        expect(res.body.token).toBeTruthy();
        expect(res.body.user.email).toBe('login@test.dev');
        expect(res.body.user).not.toHaveProperty('password');
    });

    test('rejects a wrong password', async () => {
        createUser({ email: 'login@test.dev', password: 'password123' });
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'login@test.dev', password: 'wrong-password' });
        expect(res.status).toBe(401);
    });

    test('unknown email and wrong password return the same message (no user enumeration)', async () => {
        createUser({ email: 'real@test.dev', password: 'password123' });
        const wrongPass = await request(app)
            .post('/api/auth/login')
            .send({ email: 'real@test.dev', password: 'nope' });
        const unknown = await request(app)
            .post('/api/auth/login')
            .send({ email: 'ghost@test.dev', password: 'nope' });
        expect(wrongPass.status).toBe(401);
        expect(unknown.status).toBe(401);
        expect(unknown.body.message).toBe(wrongPass.body.message);
    });

    test('rejects malformed payloads with 400', async () => {
        const res = await request(app).post('/api/auth/login').send({ email: 'x' });
        expect(res.status).toBe(400);
    });
});

describe('GET /api/auth/me', () => {
    test('requires a token', async () => {
        const res = await request(app).get('/api/auth/me');
        expect(res.status).toBe(401);
    });

    test('rejects a garbage token', async () => {
        const res = await request(app).get('/api/auth/me').set(bearer('not.a.jwt'));
        expect(res.status).toBe(401);
        expect(res.body.message).toMatch(/expired|sign in/i);
    });

    test('rejects a token whose secret no longer matches', async () => {
        const jwt = require('jsonwebtoken');
        const stale = jwt.sign({ id: 999 }, 'some-other-secret');
        const res = await request(app).get('/api/auth/me').set(bearer(stale));
        expect(res.status).toBe(401);
    });
});

describe('PUT /api/auth/me', () => {
    test('updates the display name', async () => {
        createUser({ email: 'rename@test.dev', name: 'Old Name' });
        const jwt = require('jsonwebtoken');
        const { JWT_SECRET } = require('../src/config');
        const user = require('../src/db').getSql(
            'SELECT id FROM users WHERE email = ?', ['rename@test.dev']
        );
        const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '1h' });

        const res = await request(app)
            .put('/api/auth/me')
            .set(bearer(token))
            .send({ name: 'New Display Name' });
        expect(res.status).toBe(200);
        expect(res.body.name).toBe('New Display Name');
    });

    test('rejects an empty name', async () => {
        createUser({ email: 'rename2@test.dev' });
        const token = await (async () => {
            const loginRes = await request(app)
                .post('/api/auth/login')
                .send({ email: 'rename2@test.dev', password: 'password123' });
            return loginRes.body.token;
        })();
        const res = await request(app).put('/api/auth/me').set(bearer(token)).send({ name: '' });
        expect(res.status).toBe(400);
    });
});
