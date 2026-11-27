// ShopSphere - checkout & order history routes
//
// POST /api/orders runs a single better-sqlite3 transaction that:
//   1. re-reads the cart joined with live product rows,
//   2. re-validates stock (race-safe inside the transaction),
//   3. inserts the order + snapshot line items,
//   4. decrements stock (CHECK >= 0 guards the floor),
//   5. clears the cart.
// No payment data is ever accepted or stored - this is a demo checkout.

const express = require('express');
const { getDb, allSql, getSql } = require('../db');
const { ApiError } = require('../middleware/errors');
const { requireAuth } = require('../middleware/auth');
const {
    asString,
    validateShipping,
    parseId,
} = require('../utils/validate');
const {
    SHIPPING_FLAT_CENTS,
    FREE_SHIPPING_THRESHOLD_CENTS,
} = require('../config');

const router = express.Router();

router.use(requireAuth);

const ORDER_SELECT = `
    SELECT id, user_id, status, subtotal_cents, shipping_cents, total_cents,
           ship_name, ship_email, ship_address, ship_city, ship_postal,
           ship_country, ship_phone, created_at, updated_at
    FROM orders
`;

const itemsFor = (orderId) =>
    allSql(
        `SELECT id, product_id, name, price_cents, quantity,
                (price_cents * quantity) AS line_total_cents
         FROM order_items WHERE order_id = ? ORDER BY id ASC`,
        [orderId]
    );

const shippingFor = (subtotalCents) =>
    subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_FLAT_CENTS;

// @route  POST /api/orders
// @desc   Demo checkout: validate shipping + stock, create the order,
//         decrement stock, clear the cart (all in one transaction)
// @access Private
router.post('/', (req, res) => {
    const body = req.body || {};
    const userId = req.user.id;
    let shipping = body.shipping || {};

    // Optional saved address: expand it server-side from a row the user
    // owns. Callers cannot inject arbitrary shipping fields this way.
    if (body.address_id !== undefined && body.address_id !== null && body.address_id !== '') {
        const addressId = parseId(body.address_id);
        if (!addressId) throw new ApiError(400, 'Invalid address id');
        const saved = getSql(
            `SELECT full_name, line1, line2, city, postal_code, country, phone
             FROM addresses WHERE id = ? AND user_id = ?`,
            [addressId, userId]
        );
        if (!saved) throw new ApiError(404, 'Saved address not found');
        shipping = {
            name: saved.full_name,
            email: shipping.email || req.user.email,
            address: saved.line2 ? `${saved.line1}, ${saved.line2}` : saved.line1,
            city: saved.city,
            postal: saved.postal_code,
            country: saved.country,
            phone: saved.phone,
        };
    }

    const error = validateShipping(shipping);
    if (error) throw new ApiError(400, error);

    const db = getDb();

    const createOrder = db.transaction(() => {
        const cart = allSql(
            `SELECT ci.product_id, ci.quantity, p.name, p.price_cents, p.stock, p.id AS pid
             FROM cart_items ci
             JOIN products p ON p.id = ci.product_id
             WHERE ci.user_id = ?
             ORDER BY ci.id ASC`,
            [userId]
        );

        if (cart.length === 0) {
            throw new ApiError(400, 'Your cart is empty');
        }

        // Stock re-validation happens inside the transaction so concurrent
        // checkouts cannot oversell.
        for (const line of cart) {
            if (line.quantity > line.stock) {
                throw new ApiError(
                    409,
                    `Not enough stock for "${line.name}" - only ${line.stock} unit(s) left`
                );
            }
        }

        const subtotal_cents = cart.reduce(
            (sum, line) => sum + line.price_cents * line.quantity,
            0
        );
        const shipping_cents = shippingFor(subtotal_cents);
        const total_cents = subtotal_cents + shipping_cents;

        const result = db
            .prepare(
                `INSERT INTO orders
                 (user_id, status, subtotal_cents, shipping_cents, total_cents,
                  ship_name, ship_email, ship_address, ship_city, ship_postal,
                  ship_country, ship_phone)
                 VALUES (?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .run(
                userId,
                subtotal_cents,
                shipping_cents,
                total_cents,
                asString(shipping.name),
                asString(shipping.email),
                asString(shipping.address),
                asString(shipping.city),
                asString(shipping.postal),
                asString(shipping.country),
                asString(shipping.phone)
            );

        const orderId = result.lastInsertRowid;
        const insertItem = db.prepare(
            `INSERT INTO order_items (order_id, product_id, name, price_cents, quantity)
             VALUES (?, ?, ?, ?, ?)`
        );
        const decrement = db.prepare(
            'UPDATE products SET stock = stock - ? WHERE id = ?'
        );
        for (const line of cart) {
            insertItem.run(orderId, line.product_id, line.name, line.price_cents, line.quantity);
            decrement.run(line.quantity, line.product_id);
        }
        db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(userId);

        return orderId;
    });

    const orderId = createOrder();
    const order = getSql(`${ORDER_SELECT} WHERE id = ?`, [orderId]);
    res.status(201).json({ message: 'Order placed', order: { ...order, items: itemsFor(orderId) } });
});

// @route  GET /api/orders
// @desc   Current user's order history (newest first)
// @access Private
router.get('/', (req, res) => {
    const rows = allSql(
        `${ORDER_SELECT} WHERE user_id = ? ORDER BY created_at DESC, id DESC`,
        [req.user.id]
    );
    const items = rows.map((row) => ({
        ...row,
        item_count: getSql(
            'SELECT COALESCE(SUM(quantity), 0) AS units FROM order_items WHERE order_id = ?',
            [row.id]
        ).units,
    }));
    res.json({ items });
});

// @route  GET /api/orders/:id
// @desc   Own order, or any order when admin
// @access Private (owner or admin)
router.get('/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw new ApiError(400, 'Invalid order id');
    const order = getSql(`${ORDER_SELECT} WHERE id = ?`, [id]);
    if (!order) throw new ApiError(404, 'Order not found');
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
        throw new ApiError(403, 'You do not have access to this order');
    }
    const customer = getSql('SELECT id, name, email FROM users WHERE id = ?', [order.user_id]);
    res.json({ ...order, customer, items: itemsFor(id) });
});

module.exports = router;
