// ShopSphere - Express application factory
// createApp() builds a fully wired app WITHOUT listening on a port,
// which lets Jest use supertest against the same app in production.

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { CLIENT_ORIGINS } = require('./config');
const { initDb } = require('./db');
const { notFound, errorHandler } = require('./middleware/errors');

const createApp = () => {
    initDb();

    const app = express();
    app.disable('x-powered-by');

    // Security middleware: standard hardening headers + CORS allowlist.
    app.use(helmet());
    app.use(cors({ origin: CLIENT_ORIGINS }));
    app.use(express.json({ limit: '200kb' }));

    app.get('/api/health', (req, res) => {
        res.json({ status: 'ok', service: 'shopsphere-api' });
    });

    app.use('/api/auth', require('./routes/auth'));
    app.use('/api/products', require('./routes/products'));
    app.use('/api/categories', require('./routes/categories'));
    app.use('/api/cart', require('./routes/cart'));
    app.use('/api/wishlist', require('./routes/wishlist'));
    app.use('/api/addresses', require('./routes/addresses'));
    app.use('/api/orders', require('./routes/orders'));
    app.use('/api/admin', require('./routes/admin'));

    app.use(notFound);
    app.use(errorHandler);
    return app;
};

module.exports = { createApp };
