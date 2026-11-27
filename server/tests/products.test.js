// Product catalog: listing, search, filters, sorting, pagination,
// and admin CRUD with role enforcement.

const {
    app, request, resetData, seedCatalog, createUser, login, bearer, closeDb,
} = require('./helpers');

beforeEach(() => {
    resetData();
    seedCatalog();
});

afterAll(() => {
    closeDb();
});

describe('GET /api/products', () => {
    test('returns paginated items with category names', async () => {
        const res = await request(app).get('/api/products');
        expect(res.status).toBe(200);
        expect(res.body.total).toBe(5);
        expect(res.body.page).toBe(1);
        expect(res.body.items).toHaveLength(5);
        expect(res.body.items[0]).toEqual(
            expect.objectContaining({ category_name: expect.any(String) })
        );
        expect(res.body.items[0]).not.toHaveProperty('password');
    });

    test('searches name, description, and brand case-insensitively', async () => {
        const res = await request(app).get('/api/products').query({ q: 'ALPHA' });
        expect(res.status).toBe(200);
        expect(res.body.total).toBe(1);
        expect(res.body.items[0].slug).toBe('alpha-product');
    });

    test('treats LIKE wildcards in search as literal text', async () => {
        const res = await request(app).get('/api/products').query({ q: '%' });
        expect(res.status).toBe(200);
        expect(res.body.total).toBe(0);
    });

    test('filters by category slug', async () => {
        const res = await request(app).get('/api/products').query({ category: 'second-cat' });
        expect(res.body.total).toBe(1);
        expect(res.body.items[0].slug).toBe('epsilon-product');
    });

    test('filters by price range (cents)', async () => {
        const res = await request(app)
            .get('/api/products')
            .query({ minPrice: 2000, maxPrice: 4000 });
        expect(res.status).toBe(200);
        expect(res.body.items.map((i) => i.slug).sort()).toEqual([
            'beta-product',
            'epsilon-product',
        ]);
    });

    test('rejects non-integer price bounds', async () => {
        const res = await request(app).get('/api/products').query({ minPrice: 'abc' });
        expect(res.status).toBe(400);
    });

    test('sorts by price ascending and descending', async () => {
        const asc = await request(app).get('/api/products').query({ sort: 'price_asc' });
        expect(asc.body.items[0].slug).toBe('delta-product');
        const desc = await request(app).get('/api/products').query({ sort: 'price_desc' });
        expect(desc.body.items[0].slug).toBe('gamma-product');
    });

    test('paginates with limit and page', async () => {
        const page1 = await request(app).get('/api/products').query({ limit: 2, page: 1 });
        const page2 = await request(app).get('/api/products').query({ limit: 2, page: 2 });
        expect(page1.body.items).toHaveLength(2);
        expect(page2.body.items).toHaveLength(2);
        expect(page1.body.pages).toBe(3);
        expect(page1.body.items[0].id).not.toBe(page2.body.items[0].id);
    });

    test('filters featured products', async () => {
        const res = await request(app).get('/api/products').query({ featured: '1' });
        expect(res.status).toBe(200);
        expect(res.body.total).toBe(2);
        expect(res.body.items.every((i) => i.featured === 1)).toBe(true);
    });
});

describe('GET /api/products/:slug', () => {
    test('returns a full product detail', async () => {
        const res = await request(app).get('/api/products/alpha-product');
        expect(res.status).toBe(200);
        expect(res.body).toEqual(
            expect.objectContaining({
                name: 'Alpha Product',
                price_cents: 1000,
                stock: 10,
                category_name: 'Test Cat',
            })
        );
    });

    test('404s for an unknown slug', async () => {
        const res = await request(app).get('/api/products/no-such-product');
        expect(res.status).toBe(404);
    });
});

describe('admin product CRUD', () => {
    test('anonymous create is rejected', async () => {
        const res = await request(app).post('/api/products').send({ name: 'X' });
        expect(res.status).toBe(401);
    });

    test('customer create is forbidden', async () => {
        createUser({ email: 'cust@test.dev', role: 'customer' });
        const token = await login('cust@test.dev', 'password123');
        const res = await request(app)
            .post('/api/products')
            .set(bearer(token))
            .send({ name: 'Sneaky Product' });
        expect(res.status).toBe(403);
    });

    test('admin can create, update, and delete a product', async () => {
        createUser({ email: 'admin@test.dev', role: 'admin' });
        const token = await login('admin@test.dev', 'password123');
        const cat = require('../src/db').getSql(
            'SELECT id FROM categories WHERE slug = ?', ['test-cat']
        );

        const created = await request(app)
            .post('/api/products')
            .set(bearer(token))
            .send({
                name: 'Admin Made',
                slug: 'admin-made',
                description: 'Created by the admin test suite.',
                price_cents: 4200,
                stock: 7,
                category_id: cat.id,
                featured: true,
            });
        expect(created.status).toBe(201);
        expect(created.body.id).toBeGreaterThan(0);

        const updated = await request(app)
            .put(`/api/products/${created.body.id}`)
            .set(bearer(token))
            .send({ ...created.body, price_cents: 5500, stock: 3 });
        expect(updated.status).toBe(200);
        expect(updated.body.price_cents).toBe(5500);
        expect(updated.body.stock).toBe(3);

        const removed = await request(app)
            .delete(`/api/products/${created.body.id}`)
            .set(bearer(token));
        expect(removed.status).toBe(200);
        const gone = await request(app).get('/api/products/admin-made');
        expect(gone.status).toBe(404);
    });

    test('rejects a duplicate slug', async () => {
        createUser({ email: 'admin2@test.dev', role: 'admin' });
        const token = await login('admin2@test.dev', 'password123');
        const cat = require('../src/db').getSql(
            'SELECT id FROM categories WHERE slug = ?', ['test-cat']
        );
        const res = await request(app)
            .post('/api/products')
            .set(bearer(token))
            .send({
                name: 'Alpha Copy',
                slug: 'alpha-product',
                description: 'Trying to collide slugs here.',
                price_cents: 100,
                stock: 1,
                category_id: cat.id,
            });
        expect(res.status).toBe(409);
    });

    test('rejects invalid prices and stock', async () => {
        createUser({ email: 'admin3@test.dev', role: 'admin' });
        const token = await login('admin3@test.dev', 'password123');
        const cat = require('../src/db').getSql(
            'SELECT id FROM categories WHERE slug = ?', ['test-cat']
        );

        const badPrice = await request(app)
            .post('/api/products')
            .set(bearer(token))
            .send({
                name: 'Bad Price', slug: 'bad-price',
                description: 'Price is zero which is invalid.',
                price_cents: 0, stock: 1, category_id: cat.id,
            });
        expect(badPrice.status).toBe(400);

        const badStock = await request(app)
            .post('/api/products')
            .set(bearer(token))
            .send({
                name: 'Bad Stock', slug: 'bad-stock',
                description: 'Stock is negative which is invalid.',
                price_cents: 100, stock: -5, category_id: cat.id,
            });
        expect(badStock.status).toBe(400);
    });
});
