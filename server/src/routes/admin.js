// ShopSphere - admin routes (dashboard stats + order management)
// Every router here requires an authenticated administrator.

const express = require('express');
const { allSql, getSql, runSql } = require('../db');
const { ApiError } = require('../middleware/errors');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { parseId, validateStatus } = require('../utils/validate');

const router = express.Router();

router.use(requireAuth, requireAdmin);

// @route  GET /api/admin/stats
// @desc   Sales overview for the dashboard (cancelled orders excluded
//         from revenue and units sold)
// @access Admin
router.get('/stats', (req, res) => {
    const revenue = getSql(
        `SELECT COALESCE(SUM(total_cents), 0) AS revenue_cents
         FROM orders WHERE status != 'cancelled'`
    );
    const ordersCount = getSql('SELECT COUNT(*) AS count FROM orders');
    const units = getSql(
        `SELECT COALESCE(SUM(oi.quantity), 0) AS units
         FROM order_items oi JOIN orders o ON o.id = oi.order_id
         WHERE o.status != 'cancelled'`
    );
    const customers = getSql(`SELECT COUNT(*) AS count FROM users WHERE role = 'customer'`);
    const statusCounts = allSql(
        'SELECT status, COUNT(*) AS count FROM orders GROUP BY status'
    );

    const low_stock = allSql(
        `SELECT id, name, slug, stock, image_url
         FROM products WHERE stock <= 5 ORDER BY stock ASC, name ASC LIMIT 8`
    );
    const recent_orders = allSql(
        `SELECT o.id, o.status, o.total_cents, o.created_at, o.ship_name,
                (SELECT COALESCE(SUM(quantity), 0) FROM order_items WHERE order_id = o.id) AS units
         FROM orders o ORDER BY o.created_at DESC, o.id DESC LIMIT 5`
    );
    const top_products = allSql(
        `SELECT p.id, p.name, p.slug, p.image_url,
                SUM(oi.quantity) AS units_sold,
                SUM(oi.quantity * oi.price_cents) AS revenue_cents
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         JOIN products p ON p.id = oi.product_id
         WHERE o.status != 'cancelled'
         GROUP BY p.id
         ORDER BY units_sold DESC, revenue_cents DESC
         LIMIT 5`
    );

    res.json({
        revenue_cents: revenue.revenue_cents,
        orders_count: ordersCount.count,
        units_sold: units.units,
        customers: customers.count,
        status_counts: Object.fromEntries(statusCounts.map((row) => [row.status, row.count])),
        low_stock,
        recent_orders,
        top_products,
    });
});

// @route  GET /api/admin/orders
// @desc   All orders (optionally filtered by status), newest first
// @access Admin
router.get('/orders', (req, res) => {
    const status = req.query.status;
    const params = [];
    let where = '';
    if (status !== undefined && status !== '') {
        const error = validateStatus(status);
        if (error) throw new ApiError(400, error);
        where = 'WHERE o.status = ?';
        params.push(status);
    }
    const items = allSql(
        `SELECT o.id, o.user_id, o.status, o.subtotal_cents, o.shipping_cents, o.total_cents,
                o.ship_name, o.ship_city, o.created_at, o.updated_at,
                u.name AS customer_name, u.email AS customer_email,
                (SELECT COALESCE(SUM(quantity), 0) FROM order_items WHERE order_id = o.id) AS units
         FROM orders o
         JOIN users u ON u.id = o.user_id
         ${where}
         ORDER BY o.created_at DESC, o.id DESC`,
        params
    );
    res.json({ items });
});

// @route  PATCH /api/admin/orders/:id
// @desc   Update order status
// @access Admin
router.patch('/orders/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw new ApiError(400, 'Invalid order id');
    const status = (req.body || {}).status;
    const error = validateStatus(status);
    if (error) throw new ApiError(400, error);

    if (!getSql('SELECT id FROM orders WHERE id = ?', [id])) {
        throw new ApiError(404, 'Order not found');
    }
    runSql('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
        status,
        id,
    ]);
    const order = getSql('SELECT * FROM orders WHERE id = ?', [id]);
    res.json(order);
});

module.exports = router;
