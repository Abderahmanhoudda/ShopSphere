// Shared test helpers: one app instance, clean database per test,
// tiny factories for users and sample catalog rows.

const request = require('supertest');
const bcrypt = require('bcryptjs');
const { createApp } = require('../src/app');
const { getDb, runSql, getSql, allSql, closeDb } = require('../src/db');

// setup.js already pinned DB_PATH/JWT_SECRET before this module loads.
const app = createApp();

const resetData = () => {
    const db = getDb();
    // Child tables first so foreign keys stay satisfied.
    db.exec(`
        DELETE FROM order_items;
        DELETE FROM orders;
        DELETE FROM wishlist_items;
        DELETE FROM cart_items;
        DELETE FROM addresses;
        DELETE FROM products;
        DELETE FROM categories;
        DELETE FROM users;
    `);
};

const createUser = ({
    name = 'Test User',
    email = 'user@test.dev',
    password = 'password123',
    role = 'customer',
} = {}) => {
    runSql('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [
        name,
        email,
        bcrypt.hashSync(password, 4),
        role,
    ]);
    return getSql('SELECT id, name, email, role FROM users WHERE email = ?', [email]);
};

const login = async (email, password) => {
    const res = await request(app).post('/api/auth/login').send({ email, password });
    if (!res.body.token) {
        throw new Error(`login failed for ${email}: ${res.status} ${JSON.stringify(res.body)}`);
    }
    return res.body.token;
};

// Minimal two-category catalog with edge-case stock levels:
// alpha (10 in stock), beta (5), gamma (2, expensive -> free shipping),
// delta (0, out of stock), epsilon in a second category.
const seedCatalog = () => {
    runSql(`INSERT INTO categories (name, slug, description) VALUES
        ('Test Cat', 'test-cat', 'First test category'),
        ('Second Cat', 'second-cat', 'Second test category')`);
    const cat1 = getSql('SELECT id FROM categories WHERE slug = ?', ['test-cat']).id;
    const cat2 = getSql('SELECT id FROM categories WHERE slug = ?', ['second-cat']).id;

    runSql(`INSERT INTO products
        (name, slug, brand, description, price_cents, stock, image_url, category_id, featured)
        VALUES
        ('Alpha Product', 'alpha-product', 'Acme', 'The alpha test product description.', 1000, 10, '/products/alpha.svg', ?, 1),
        ('Beta Product', 'beta-product', 'Acme', 'The beta test product description.', 2500, 5, '/products/beta.svg', ?, 0),
        ('Gamma Product', 'gamma-product', 'Gama', 'The gamma test product description.', 9900, 2, '/products/gamma.svg', ?, 1),
        ('Delta Product', 'delta-product', 'Delta', 'The delta test product description.', 500, 0, '/products/delta.svg', ?, 0),
        ('Epsilon Product', 'epsilon-product', 'Second', 'The epsilon test product description.', 3000, 8, '/products/epsilon.svg', ?, 0)`,
        [cat1, cat1, cat1, cat1, cat2]
    );
    return Object.fromEntries(
        allSql('SELECT id, slug, price_cents, stock FROM products').map((p) => [p.slug, p])
    );
};

const defaultShipping = {
    name: 'Test Buyer',
    email: 'buyer@test.dev',
    address: '42 Test Avenue',
    city: 'Testville',
    postal: '10000',
    country: 'Testland',
    phone: '+1 555 0100',
};

// Register (or reuse) a customer and return { user, token }.
const authedUser = async (email = 'buyer@test.dev') => {
    const existing = getSql('SELECT * FROM users WHERE email = ?', [email]);
    const user =
        existing || createUser({ email, name: 'Buyer', password: 'password123' });
    const token = await login(email, 'password123');
    return { user, token };
};

// Put products in the signed-in user's cart via the real API.
const fillCart = async (token, lines) => {
    for (const [slug, quantity] of lines) {
        const product = getSql('SELECT id FROM products WHERE slug = ?', [slug]);
        const res = await request(app)
            .post('/api/cart')
            .set('Authorization', `Bearer ${token}`)
            .send({ product_id: product.id, quantity });
        if (res.status !== 201) {
            throw new Error(`fillCart failed for ${slug}: ${res.status} ${JSON.stringify(res.body)}`);
        }
    }
};

const checkout = async (token, shipping = defaultShipping) =>
    request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${token}`)
        .send({ shipping });

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = {
    app,
    request,
    resetData,
    createUser,
    login,
    seedCatalog,
    defaultShipping,
    authedUser,
    fillCart,
    checkout,
    bearer,
    closeDb,
};
