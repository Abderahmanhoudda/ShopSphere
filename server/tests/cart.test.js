// Cart: authentication, quantity rules, stock caps, remove/clear.

const {
    app, request, resetData, seedCatalog, authedUser, bearer, closeDb,
} = require('./helpers');

let token;

beforeEach(async () => {
    resetData();
    seedCatalog();
    ({ token } = await authedUser());
});

afterAll(() => {
    closeDb();
});

const productId = async (slug) =>
    (await request(app).get(`/api/products/${slug}`)).body.id;

describe('GET /api/cart', () => {
    test('requires authentication', async () => {
        const res = await request(app).get('/api/cart');
        expect(res.status).toBe(401);
    });

    test('starts empty for a new customer', async () => {
        const res = await request(app).get('/api/cart').set(bearer(token));
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ items: [], subtotal_cents: 0, count: 0 });
    });
});

describe('POST /api/cart', () => {
    test('adds an item and computes the subtotal', async () => {
        const res = await request(app)
            .post('/api/cart')
            .set(bearer(token))
            .send({ product_id: await productId('alpha-product'), quantity: 2 });
        expect(res.status).toBe(201);
        expect(res.body.count).toBe(2);
        expect(res.body.subtotal_cents).toBe(2000);
        expect(res.body.items[0]).toEqual(
            expect.objectContaining({ slug: 'alpha-product', line_total_cents: 2000 })
        );
    });

    test('increments an existing line instead of duplicating it', async () => {
        const id = await productId('alpha-product');
        await request(app).post('/api/cart').set(bearer(token)).send({ product_id: id, quantity: 1 });
        const res = await request(app)
            .post('/api/cart')
            .set(bearer(token))
            .send({ product_id: id, quantity: 2 });
        expect(res.body.items).toHaveLength(1);
        expect(res.body.items[0].quantity).toBe(3);
    });

    test('refuses to exceed available stock', async () => {
        const res = await request(app)
            .post('/api/cart')
            .set(bearer(token))
            .send({ product_id: await productId('beta-product'), quantity: 99 });
        expect(res.status).toBe(409);
        expect(res.body.message).toMatch(/only 5/i);
    });

    test('caps concurrent adds at the available stock level', async () => {
        const id = await productId('beta-product'); // 5 in stock
        const results = await Promise.all(
            [1, 2, 3, 4].map(() =>
                request(app)
                    .post('/api/cart')
                    .set(bearer(token))
                    .send({ product_id: id, quantity: 2 })
            )
        );
        expect(results.filter((res) => res.status === 201).length).toBeGreaterThanOrEqual(1);
        const cart = await request(app).get('/api/cart').set(bearer(token));
        expect(cart.body.items[0].quantity).toBeLessThanOrEqual(5);
    });

    test('refuses to add an out-of-stock product', async () => {
        const res = await request(app)
            .post('/api/cart')
            .set(bearer(token))
            .send({ product_id: await productId('delta-product'), quantity: 1 });
        expect(res.status).toBe(409);
        expect(res.body.message).toMatch(/out of stock/i);
    });

    test('404s for an unknown product', async () => {
        const res = await request(app)
            .post('/api/cart')
            .set(bearer(token))
            .send({ product_id: 99999, quantity: 1 });
        expect(res.status).toBe(404);
    });
});

describe('PUT /api/cart/:productId', () => {
    test('sets an absolute quantity', async () => {
        const id = await productId('alpha-product');
        await request(app).post('/api/cart').set(bearer(token)).send({ product_id: id, quantity: 1 });
        const res = await request(app)
            .put(`/api/cart/${id}`)
            .set(bearer(token))
            .send({ quantity: 4 });
        expect(res.status).toBe(200);
        expect(res.body.items[0].quantity).toBe(4);
    });

    test('rejects zero and negative quantities', async () => {
        const id = await productId('alpha-product');
        await request(app).post('/api/cart').set(bearer(token)).send({ product_id: id, quantity: 1 });

        const zero = await request(app)
            .put(`/api/cart/${id}`).set(bearer(token)).send({ quantity: 0 });
        expect(zero.status).toBe(400);

        const negative = await request(app)
            .put(`/api/cart/${id}`).set(bearer(token)).send({ quantity: -3 });
        expect(negative.status).toBe(400);
    });

    test('rejects quantities above stock', async () => {
        const id = await productId('beta-product');
        await request(app).post('/api/cart').set(bearer(token)).send({ product_id: id, quantity: 1 });
        const res = await request(app)
            .put(`/api/cart/${id}`).set(bearer(token)).send({ quantity: 50 });
        expect(res.status).toBe(409);
    });

    test('404s when the line is not in the cart', async () => {
        const res = await request(app)
            .put(`/api/cart/${await productId('gamma-product')}`)
            .set(bearer(token))
            .send({ quantity: 1 });
        expect(res.status).toBe(404);
    });
});

describe('DELETE /api/cart', () => {
    test('removes a single line', async () => {
        const alpha = await productId('alpha-product');
        const beta = await productId('beta-product');
        await request(app).post('/api/cart').set(bearer(token)).send({ product_id: alpha, quantity: 1 });
        await request(app).post('/api/cart').set(bearer(token)).send({ product_id: beta, quantity: 1 });

        const res = await request(app).delete(`/api/cart/${alpha}`).set(bearer(token));
        expect(res.status).toBe(200);
        expect(res.body.items).toHaveLength(1);
        expect(res.body.items[0].slug).toBe('beta-product');
    });

    test('clears the whole cart', async () => {
        await request(app)
            .post('/api/cart')
            .set(bearer(token))
            .send({ product_id: await productId('alpha-product'), quantity: 2 });
        const res = await request(app).delete('/api/cart').set(bearer(token));
        expect(res.status).toBe(200);
        expect(res.body.items).toHaveLength(0);
        expect(res.body.count).toBe(0);
    });

    test('carts are isolated per user', async () => {
        await request(app)
            .post('/api/cart')
            .set(bearer(token))
            .send({ product_id: await productId('alpha-product'), quantity: 2 });

        const second = await authedUser('other@test.dev');
        const otherCart = await request(app).get('/api/cart').set(bearer(second.token));
        expect(otherCart.body.items).toHaveLength(0);

        const myCart = await request(app).get('/api/cart').set(bearer(token));
        expect(myCart.body.items).toHaveLength(1);
    });
});
