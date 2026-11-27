// ShopSphere - server-side cart routes (authenticated users)
//
// Guests keep their cart in localStorage on the client; on sign-in the
// client merges those lines here. Every response returns the full cart
// so the client can replace its state wholesale.

const express = require('express');
const { getDb, runSql, allSql, getSql } = require('../db');
const { ApiError } = require('../middleware/errors');
const { requireAuth } = require('../middleware/auth');
const { parseId, validateQuantity } = require('../utils/validate');

const router = express.Router();

router.use(requireAuth);

const CART_SELECT = `
    SELECT ci.id, ci.product_id, ci.quantity,
           p.name, p.slug, p.brand, p.price_cents, p.stock, p.image_url,
           (p.price_cents * ci.quantity) AS line_total_cents
    FROM cart_items ci
    JOIN products p ON p.id = ci.product_id
    WHERE ci.user_id = ?
    ORDER BY ci.id ASC
`;

const cartFor = (userId) => {
    const items = allSql(CART_SELECT, [userId]);
    const subtotal_cents = items.reduce((sum, item) => sum + item.line_total_cents, 0);
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    return { items, subtotal_cents, count };
};

const getCartLine = (userId, productId) =>
    getSql('SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?', [userId, productId]);

// @route  GET /api/cart
router.get('/', (req, res) => {
    res.json(cartFor(req.user.id));
});

// @route  POST /api/cart
// @desc   Add quantity to an existing line (or create it), capped at stock
router.post('/', (req, res) => {
    const body = req.body || {};
    const productId = parseId(body.product_id);
    if (!productId) throw new ApiError(400, 'Invalid product id');
    const quantity = body.quantity === undefined ? 1 : Number(body.quantity);

    const product = getSql('SELECT id, stock FROM products WHERE id = ?', [productId]);
    if (!product) throw new ApiError(404, 'Product not found');

    // Validate the raw input first: a non-positive quantity must never
    // silently no-op against an existing line.
    const inputError = validateQuantity(quantity, null);
    if (inputError) throw new ApiError(inputError.status, inputError.message);

    // Re-check the current line and write the new quantity atomically so
    // concurrent adds cannot push the cart past the live stock level.
    const addToCart = getDb().transaction(() => {
        const line = getCartLine(req.user.id, productId);
        const desired = (line ? line.quantity : 0) + quantity;

        const error = validateQuantity(desired, product.stock);
        if (error) throw new ApiError(error.status, error.message);

        if (line) {
            runSql('UPDATE cart_items SET quantity = ? WHERE id = ?', [desired, line.id]);
        } else {
            runSql('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)', [
                req.user.id,
                productId,
                desired,
            ]);
        }
    });
    addToCart();
    res.status(201).json(cartFor(req.user.id));
});

// @route  PUT /api/cart/:productId
// @desc   Set an absolute quantity (1..stock)
router.put('/:productId', (req, res) => {
    const productId = parseId(req.params.productId);
    if (!productId) throw new ApiError(400, 'Invalid product id');
    const quantity = Number((req.body || {}).quantity);

    const line = getCartLine(req.user.id, productId);
    if (!line) throw new ApiError(404, 'That item is not in your cart');

    const product = getSql('SELECT stock FROM products WHERE id = ?', [productId]);
    const error = validateQuantity(quantity, product ? product.stock : 0);
    if (error) throw new ApiError(error.status, error.message);

    runSql('UPDATE cart_items SET quantity = ? WHERE id = ?', [quantity, line.id]);
    res.json(cartFor(req.user.id));
});

// @route  DELETE /api/cart/:productId
router.delete('/:productId', (req, res) => {
    const productId = parseId(req.params.productId);
    if (!productId) throw new ApiError(400, 'Invalid product id');
    runSql('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?', [
        req.user.id,
        productId,
    ]);
    res.json(cartFor(req.user.id));
});

// @route  DELETE /api/cart
// @desc   Clear the whole cart
router.delete('/', (req, res) => {
    runSql('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    res.json(cartFor(req.user.id));
});

module.exports = router;
