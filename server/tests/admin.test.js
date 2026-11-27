// Admin area: RBAC enforcement, dashboard statistics, order
// management, and category CRUD.

const {
    app, request, resetData, seedCatalog, authedUser, fillCart, checkout,
    bearer, closeDb,
} = require('./helpers');
const { getSql } = require('../src/db');

let adminToken;
let customerToken;

beforeEach(async () => {
    resetData();
    seedCatalog();
    ({ token: adminToken } = await authedUser('root@test.dev'));
    ({ token: customerToken } = await authedUser('buyer@test.dev'));

    // Flip the first user to admin directly in the database.
    const admin = getSql('SELECT id FROM users WHERE email = ?', ['root@test.dev']);
    require('../src/db').runSql('UPDATE users SET role = ? WHERE id = ?', ['admin', admin.id]);
});

afterAll(() => {
    closeDb();
});

describe('admin authorization', () => {
    test('anonymous requests are rejected with 401', async () => {
        const res = await request(app).get('/api/admin/stats');
        expect(res.status).toBe(401);
    });

    test('authenticated customers are rejected with 403', async () => {
        const res = await request(app).get('/api/admin/stats').set(bearer(customerToken));
        expect(res.status).toBe(403);
        expect(res.body.message).toMatch(/administrator/i);
    });

    test('administrators are allowed', async () => {
        const res = await request(app).get('/api/admin/stats').set(bearer(adminToken));
        expect(res.status).toBe(200);
    });
});

describe('GET /api/admin/stats', () => {
    test('reports revenue, orders, units, and customers', async () => {
        await fillCart(customerToken, [['alpha-product', 2]]); // $20.00 + shipping
        await checkout(customerToken);

        const res = await request(app).get('/api/admin/stats').set(bearer(adminToken));
        expect(res.status).toBe(200);
        expect(res.body.orders_count).toBe(1);
        expect(res.body.units_sold).toBe(2);
        expect(res.body.revenue_cents).toBe(2599); // 2000 + 599 shipping
        expect(res.body.customers).toBe(1); // buyer only (root was promoted to admin)
        expect(res.body.status_counts.pending).toBe(1);
        expect(res.body.recent_orders).toHaveLength(1);
        expect(res.body.top_products[0]).toEqual(
            expect.objectContaining({ slug: 'alpha-product', units_sold: 2 })
        );
    });

    test('flags low-stock products (<= 5 units)', async () => {
        const res = await request(app).get('/api/admin/stats').set(bearer(adminToken));
        const names = res.body.low_stock.map((p) => p.slug);
        expect(names).toContain('delta-product'); // 0 in stock
        expect(names).toContain('gamma-product'); // 2 in stock
        expect(names).not.toContain('alpha-product'); // 10 in stock
    });

    test('cancelled orders are excluded from revenue', async () => {
        await fillCart(customerToken, [['gamma-product', 1]]);
        const placed = await checkout(customerToken);
        await request(app)
            .patch(`/api/admin/orders/${placed.body.order.id}`)
            .set(bearer(adminToken))
            .send({ status: 'cancelled' });

        const res = await request(app).get('/api/admin/stats').set(bearer(adminToken));
        expect(res.body.revenue_cents).toBe(0);
        expect(res.body.units_sold).toBe(0);
        expect(res.body.status_counts.cancelled).toBe(1);
    });
});

describe('admin order management', () => {
    test('lists every customer\'s orders and filters by status', async () => {
        await fillCart(customerToken, [['alpha-product', 1]]);
        await checkout(customerToken);

        const all = await request(app).get('/api/admin/orders').set(bearer(adminToken));
        expect(all.status).toBe(200);
        expect(all.body.items).toHaveLength(1);
        expect(all.body.items[0].customer_email).toBe('buyer@test.dev');
        expect(all.body.items[0].units).toBe(1);

        const pending = await request(app)
            .get('/api/admin/orders')
            .query({ status: 'pending' })
            .set(bearer(adminToken));
        expect(pending.body.items).toHaveLength(1);

        const shipped = await request(app)
            .get('/api/admin/orders')
            .query({ status: 'shipped' })
            .set(bearer(adminToken));
        expect(shipped.body.items).toHaveLength(0);
    });

    test('rejects an invalid status filter', async () => {
        const res = await request(app)
            .get('/api/admin/orders')
            .query({ status: 'bogus' })
            .set(bearer(adminToken));
        expect(res.status).toBe(400);
    });

    test('updates an order status', async () => {
        await fillCart(customerToken, [['alpha-product', 1]]);
        const placed = await checkout(customerToken);

        const res = await request(app)
            .patch(`/api/admin/orders/${placed.body.order.id}`)
            .set(bearer(adminToken))
            .send({ status: 'shipped' });
        expect(res.status).toBe(200);
        expect(res.body.status).toBe('shipped');
        expect(res.body.updated_at).toBeTruthy();
    });

    test('rejects an invalid status value and unknown orders', async () => {
        await fillCart(customerToken, [['alpha-product', 1]]);
        const placed = await checkout(customerToken);

        const bad = await request(app)
            .patch(`/api/admin/orders/${placed.body.order.id}`)
            .set(bearer(adminToken))
            .send({ status: 'teleported' });
        expect(bad.status).toBe(400);

        const missing = await request(app)
            .patch('/api/admin/orders/999999')
            .set(bearer(adminToken))
            .send({ status: 'shipped' });
        expect(missing.status).toBe(404);
    });

    test('customers cannot see the admin order list', async () => {
        const res = await request(app).get('/api/admin/orders').set(bearer(customerToken));
        expect(res.status).toBe(403);
    });
});

describe('category management', () => {
    test('admin can create and update a category', async () => {
        const created = await request(app)
            .post('/api/categories')
            .set(bearer(adminToken))
            .send({ name: 'Books', slug: 'books', description: 'Paper and pixels' });
        expect(created.status).toBe(201);

        const updated = await request(app)
            .put(`/api/categories/${created.body.id}`)
            .set(bearer(adminToken))
            .send({ ...created.body, name: 'Books & Zines' });
        expect(updated.status).toBe(200);
        expect(updated.body.name).toBe('Books & Zines');
    });

    test('category deletion is blocked while products reference it', async () => {
        const cat = getSql('SELECT id FROM categories WHERE slug = ?', ['test-cat']);
        const res = await request(app)
            .delete(`/api/categories/${cat.id}`)
            .set(bearer(adminToken));
        expect(res.status).toBe(409);
        expect(res.body.message).toMatch(/still use/i);
    });

    test('category deletion works once empty', async () => {
        const created = await request(app)
            .post('/api/categories')
            .set(bearer(adminToken))
            .send({ name: 'Empty Cat', slug: 'empty-cat' });
        const res = await request(app)
            .delete(`/api/categories/${created.body.id}`)
            .set(bearer(adminToken));
        expect(res.status).toBe(200);

        const list = await request(app).get('/api/categories');
        expect(list.body.items.find((c) => c.slug === 'empty-cat')).toBeUndefined();
    });

    test('customers cannot manage categories', async () => {
        const res = await request(app)
            .post('/api/categories')
            .set(bearer(customerToken))
            .send({ name: 'Nope', slug: 'nope' });
        expect(res.status).toBe(403);
    });
});
