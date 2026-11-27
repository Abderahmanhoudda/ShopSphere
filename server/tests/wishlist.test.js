// Wishlist: authentication, idempotent add/remove, product validation.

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

describe('GET /api/wishlist', () => {
    test('requires authentication', async () => {
        const res = await request(app).get('/api/wishlist');
        expect(res.status).toBe(401);
    });

    test('starts empty', async () => {
        const res = await request(app).get('/api/wishlist').set(bearer(token));
        expect(res.status).toBe(200);
        expect(res.body.items).toEqual([]);
    });
});

describe('POST /api/wishlist', () => {
    test('adds a product with full details', async () => {
        const res = await request(app)
            .post('/api/wishlist')
            .set(bearer(token))
            .send({ product_id: await productId('alpha-product') });
        expect(res.status).toBe(201);
        expect(res.body.items).toHaveLength(1);
        expect(res.body.items[0]).toEqual(
            expect.objectContaining({
                slug: 'alpha-product',
                price_cents: 1000,
                category_name: 'Test Cat',
            })
        );
    });

    test('is idempotent - adding twice keeps one row', async () => {
        const id = await productId('alpha-product');
        await request(app).post('/api/wishlist').set(bearer(token)).send({ product_id: id });
        const second = await request(app)
            .post('/api/wishlist')
            .set(bearer(token))
            .send({ product_id: id });
        expect(second.status).toBe(201);
        expect(second.body.items).toHaveLength(1);
    });

    test('404s for an unknown product', async () => {
        const res = await request(app)
            .post('/api/wishlist')
            .set(bearer(token))
            .send({ product_id: 424242 });
        expect(res.status).toBe(404);
    });

    test('requires authentication', async () => {
        const res = await request(app)
            .post('/api/wishlist')
            .send({ product_id: await productId('alpha-product') });
        expect(res.status).toBe(401);
    });
});

describe('DELETE /api/wishlist/:productId', () => {
    test('removes an item and stays idempotent', async () => {
        const id = await productId('alpha-product');
        await request(app).post('/api/wishlist').set(bearer(token)).send({ product_id: id });

        const removed = await request(app)
            .delete(`/api/wishlist/${id}`)
            .set(bearer(token));
        expect(removed.status).toBe(200);
        expect(removed.body.items).toHaveLength(0);

        const again = await request(app).delete(`/api/wishlist/${id}`).set(bearer(token));
        expect(again.status).toBe(200);
        expect(again.body.items).toHaveLength(0);
    });

    test('wishlist is isolated per user', async () => {
        await request(app)
            .post('/api/wishlist')
            .set(bearer(token))
            .send({ product_id: await productId('alpha-product') });

        const second = await authedUser('other@test.dev');
        const theirs = await request(app).get('/api/wishlist').set(bearer(second.token));
        expect(theirs.body.items).toHaveLength(0);
    });
});
