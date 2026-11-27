// ShopSphere - wishlist routes (authenticated users)

const express = require('express');
const { runSql, allSql, getSql } = require('../db');
const { ApiError } = require('../middleware/errors');
const { requireAuth } = require('../middleware/auth');
const { parseId } = require('../utils/validate');

const router = express.Router();

router.use(requireAuth);

const WISHLIST_SELECT = `
    SELECT w.product_id, w.added_at,
           p.name, p.slug, p.brand, p.price_cents, p.stock, p.image_url, p.description,
           c.name AS category_name
    FROM wishlist_items w
    JOIN products p ON p.id = w.product_id
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE w.user_id = ?
    ORDER BY w.added_at DESC, w.product_id DESC
`;

const wishlistFor = (userId) => ({ items: allSql(WISHLIST_SELECT, [userId]) });

// @route  GET /api/wishlist
router.get('/', (req, res) => {
    res.json(wishlistFor(req.user.id));
});

// @route  POST /api/wishlist
// @desc   Add a product (idempotent - re-adding is a no-op)
router.post('/', (req, res) => {
    const productId = parseId((req.body || {}).product_id);
    if (!productId) throw new ApiError(400, 'Invalid product id');
    if (!getSql('SELECT id FROM products WHERE id = ?', [productId])) {
        throw new ApiError(404, 'Product not found');
    }
    runSql(
        'INSERT OR IGNORE INTO wishlist_items (user_id, product_id) VALUES (?, ?)',
        [req.user.id, productId]
    );
    res.status(201).json(wishlistFor(req.user.id));
});

// @route  DELETE /api/wishlist/:productId
// @desc   Idempotent removal
router.delete('/:productId', (req, res) => {
    const productId = parseId(req.params.productId);
    if (!productId) throw new ApiError(400, 'Invalid product id');
    runSql('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?', [
        req.user.id,
        productId,
    ]);
    res.json(wishlistFor(req.user.id));
});

module.exports = router;
