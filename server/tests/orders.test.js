// Checkout: validation, stock transactions, totals, order history,
// and ownership checks.

const {
    app, request, resetData, seedCatalog, authedUser, fillCart, checkout,
    defaultShipping, bearer, closeDb,
} = require('./helpers');
const { getSql, runSql } = require('../src/db');

let token;

beforeEach(async () => {
    resetData();
    seedCatalog();
    ({ token } = await authedUser());
});

afterAll(() => {
    closeDb();
});

describe('POST /api/orders (demo checkout)', () => {
    test('creates an order, decrements stock, and clears the cart', async () => {
        await fillCart(token, [['alpha-product', 2]]);
        const res = await checkout(token);

        expect(res.status).toBe(201);
        const order = res.body.order;
        expect(order.status).toBe('pending');
        expect(order.subtotal_cents).toBe(2000);
        expect(order.shipping_cents).toBe(599); // under the $50 free-shipping threshold
        expect(order.total_cents).toBe(2599);
        expect(order.items).toHaveLength(1);
        expect(order.items[0]).toEqual(
            expect.objectContaining({ name: 'Alpha Product', price_cents: 1000, quantity: 2 })
        );

        // Stock moved and the cart was emptied - both inside the transaction.
        const product = getSql('SELECT stock FROM products WHERE slug = ?', ['alpha-product']);
        expect(product.stock).toBe(8);
        const cart = await request(app).get('/api/cart').set(bearer(token));
        expect(cart.body.items).toHaveLength(0);
    });

    test('grants free shipping at exactly $50.00 subtotal', async () => {
        await fillCart(token, [['beta-product', 2]]); // 2 x $25.00 = $50.00
        const res = await checkout(token);
        expect(res.status).toBe(201);
        expect(res.body.order.subtotal_cents).toBe(5000);
        expect(res.body.order.shipping_cents).toBe(0);
        expect(res.body.order.total_cents).toBe(5000);
    });

    test('rejects an empty cart', async () => {
        const res = await checkout(token);
        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/cart is empty/i);
    });

    test('rejects invalid shipping information', async () => {
        await fillCart(token, [['alpha-product', 1]]);
        const res = await checkout(token, { ...defaultShipping, email: 'not-an-email' });
        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/email/i);

        // Nothing should have been persisted after the validation failure.
        const orders = await request(app).get('/api/orders').set(bearer(token));
        expect(orders.body.items).toHaveLength(0);
        const product = getSql('SELECT stock FROM products WHERE slug = ?', ['alpha-product']);
        expect(product.stock).toBe(10);
    });

    test('rejects a missing shipping field', async () => {
        await fillCart(token, [['alpha-product', 1]]);
        const { city, ...withoutCity } = defaultShipping;
        void city;
        const res = await checkout(token, withoutCity);
        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/city/i);
    });

    test('fails with 409 when stock shrinks after items were carted', async () => {
        await fillCart(token, [['gamma-product', 2]]); // stock is exactly 2
        // Simulate a concurrent buyer: an admin (or another checkout) takes stock.
        runSql('UPDATE products SET stock = 1 WHERE slug = ?', ['gamma-product']);

        const res = await checkout(token);
        expect(res.status).toBe(409);
        expect(res.body.message).toMatch(/not enough stock/i);

        // Transaction rolled back: no order, stock untouched, cart intact.
        const orders = await request(app).get('/api/orders').set(bearer(token));
        expect(orders.body.items).toHaveLength(0);
        const product = getSql('SELECT stock FROM products WHERE slug = ?', ['gamma-product']);
        expect(product.stock).toBe(1);
        const cart = await request(app).get('/api/cart').set(bearer(token));
        expect(cart.body.items).toHaveLength(1);
    });

    test('requires authentication', async () => {
        const res = await request(app).post('/api/orders').send({ shipping: defaultShipping });
        expect(res.status).toBe(401);
    });
});

describe('GET /api/orders', () => {
    test('lists only the current customer\'s orders', async () => {
        await fillCart(token, [['alpha-product', 1]]);
        await checkout(token);

        const mine = await request(app).get('/api/orders').set(bearer(token));
        expect(mine.status).toBe(200);
        expect(mine.body.items).toHaveLength(1);
        expect(mine.body.items[0].item_count).toBe(1);

        const other = await authedUser('stranger@test.dev');
        const theirs = await request(app).get('/api/orders').set(bearer(other.token));
        expect(theirs.body.items).toHaveLength(0);
    });

    test('order detail returns items, shipping, and snapshot prices', async () => {
        await fillCart(token, [['beta-product', 1]]);
        const placed = await checkout(token);
        const id = placed.body.order.id;

        const res = await request(app).get(`/api/orders/${id}`).set(bearer(token));
        expect(res.status).toBe(200);
        expect(res.body.ship_address).toBe(defaultShipping.address);
        expect(res.body.items[0].price_cents).toBe(2500);
        expect(res.body.customer.email).toBe('buyer@test.dev');
    });

    test('blocks access to another customer\'s order', async () => {
        await fillCart(token, [['alpha-product', 1]]);
        const placed = await checkout(token);

        const stranger = await authedUser('stranger@test.dev');
        const res = await request(app)
            .get(`/api/orders/${placed.body.order.id}`)
            .set(bearer(stranger.token));
        expect(res.status).toBe(403);
    });

    test('404s for an unknown order', async () => {
        const res = await request(app).get('/api/orders/999999').set(bearer(token));
        expect(res.status).toBe(404);
    });
});
