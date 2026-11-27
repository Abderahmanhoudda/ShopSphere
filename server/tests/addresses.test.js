// Saved addresses: ownership, defaults, validation, and checkout integration.

const {
    app, request, resetData, seedCatalog, authedUser, bearer, fillCart,
} = require('./helpers');

const validAddress = {
    label: 'Home',
    full_name: 'Demo Buyer',
    line1: '42 Sample Street',
    line2: 'Apt 3',
    city: 'Springfield',
    postal_code: '12345',
    country: 'USA',
    phone: '+1 555 0100',
};

beforeEach(() => {
    resetData();
    seedCatalog();
});

describe('/api/addresses', () => {
    test('requires authentication', async () => {
        const res = await request(app).get('/api/addresses');
        expect(res.status).toBe(401);
    });

    test('creates an address and makes the first one default', async () => {
        const { token } = await authedUser();
        const res = await request(app)
            .post('/api/addresses')
            .set(bearer(token))
            .send(validAddress);

        expect(res.status).toBe(201);
        expect(res.body).toEqual(expect.objectContaining({ is_default: 1, label: 'Home' }));

        const list = await request(app).get('/api/addresses').set(bearer(token));
        expect(list.body.items).toHaveLength(1);
        expect(list.body.items[0]).not.toHaveProperty('password');
    });

    test('validates fields and rejects malformed ids with 400', async () => {
        const { token } = await authedUser();
        const bad = await request(app)
            .post('/api/addresses')
            .set(bearer(token))
            .send({ ...validAddress, city: '' });
        expect(bad.status).toBe(400);

        const id = await request(app)
            .post('/api/addresses')
            .set(bearer(token))
            .send(validAddress);
        const malformed = await request(app)
            .put('/api/addresses/not-a-number')
            .set(bearer(token))
            .send(validAddress);
        expect(malformed.status).toBe(400);
        expect(id.status).toBe(201);
    });

    test('does not allow updating or deleting another user\'s address', async () => {
        const owner = await authedUser('owner@test.dev');
        const other = await authedUser('other@test.dev');
        const created = await request(app)
            .post('/api/addresses')
            .set(bearer(owner.token))
            .send(validAddress);
        const id = created.body.id;

        const update = await request(app)
            .put(`/api/addresses/${id}`)
            .set(bearer(other.token))
            .send({ ...validAddress, city: 'Hacked' });
        expect(update.status).toBe(404);

        const remove = await request(app)
            .delete(`/api/addresses/${id}`)
            .set(bearer(other.token));
        expect(remove.status).toBe(404);

        const stillThere = await request(app).get('/api/addresses').set(bearer(owner.token));
        expect(stillThere.body.items[0].city).toBe('Springfield');
    });

    test('setting a new default clears the old one; deleting it promotes a remaining address', async () => {
        const { token } = await authedUser();
        const first = await request(app)
            .post('/api/addresses')
            .set(bearer(token))
            .send(validAddress);
        const second = await request(app)
            .post('/api/addresses')
            .set(bearer(token))
            .send({ ...validAddress, label: 'Work', line1: '9 Office Road', is_default: true });

        let list = await request(app).get('/api/addresses').set(bearer(token));
        const defaults = list.body.items.filter((a) => a.is_default);
        expect(defaults).toHaveLength(1);
        expect(defaults[0].id).toBe(second.body.id);

        await request(app).delete(`/api/addresses/${second.body.id}`).set(bearer(token));
        list = await request(app).get('/api/addresses').set(bearer(token));
        expect(list.body.items).toHaveLength(1);
        expect(list.body.items[0].id).toBe(first.body.id);
        expect(list.body.items[0].is_default).toBe(1);
    });

    test('checkout can expand an owned saved address and rejects a foreign one', async () => {
        const owner = await authedUser('checkout-owner@test.dev');
        const other = await authedUser('checkout-other@test.dev');
        const saved = await request(app)
            .post('/api/addresses')
            .set(bearer(owner.token))
            .send(validAddress);
        const foreign = await request(app)
            .post('/api/addresses')
            .set(bearer(other.token))
            .send(validAddress);

        await fillCart(owner.token, [['alpha-product', 1]]);
        const ok = await request(app)
            .post('/api/orders')
            .set(bearer(owner.token))
            .send({ address_id: saved.body.id, email: 'buyer@test.dev' });
        expect(ok.status).toBe(201);
        expect(ok.body.order.ship_address).toBe('42 Sample Street, Apt 3');
        expect(ok.body.order.ship_name).toBe('Demo Buyer');

        await fillCart(owner.token, [['alpha-product', 1]]);
        const denied = await request(app)
            .post('/api/orders')
            .set(bearer(owner.token))
            .send({ address_id: foreign.body.id, email: 'buyer@test.dev' });
        expect(denied.status).toBe(404);
    });
});
