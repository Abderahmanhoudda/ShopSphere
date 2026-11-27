// ShopSphere - product catalog routes
// Public listing/detail + admin CRUD (role enforced server-side).

const express = require('express');
const { runSql, allSql, getSql } = require('../db');
const { ApiError } = require('../middleware/errors');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const {
    asString,
    parseId,
    validateProduct,
    PRODUCT_SORTS,
} = require('../utils/validate');

const router = express.Router();

const PRODUCT_SELECT = `
    SELECT p.id, p.name, p.slug, p.brand, p.description, p.price_cents, p.stock,
           p.image_url, p.category_id, p.featured, p.created_at, p.updated_at,
           c.name AS category_name, c.slug AS category_slug
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
`;

// Escape LIKE wildcards so user input is matched literally.
const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');

// @route  GET /api/products
// @desc   List products with search, category, price filters, sort, pagination
//         Query: q, category (slug), minPrice/maxPrice (cents), sort, page, limit, featured
// @access Public
router.get('/', (req, res) => {
    const { q, category, minPrice, maxPrice, sort, featured } = req.query;

    const where = [];
    const params = [];

    if (q !== undefined && asString(q) !== '') {
        const term = `%${escapeLike(asString(q))}%`;
        where.push("(p.name LIKE ? ESCAPE '\\' OR p.description LIKE ? ESCAPE '\\' OR p.brand LIKE ? ESCAPE '\\')");
        params.push(term, term, term);
    }
    if (category !== undefined && asString(category) !== '') {
        where.push('c.slug = ?');
        params.push(asString(category));
    }
    if (minPrice !== undefined && minPrice !== '') {
        const min = Number(minPrice);
        if (!Number.isInteger(min) || min < 0) {
            throw new ApiError(400, 'minPrice must be a non-negative integer (cents)');
        }
        where.push('p.price_cents >= ?');
        params.push(min);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
        const max = Number(maxPrice);
        if (!Number.isInteger(max) || max < 0) {
            throw new ApiError(400, 'maxPrice must be a non-negative integer (cents)');
        }
        where.push('p.price_cents <= ?');
        params.push(max);
    }
    if (featured !== undefined && ['1', 'true'].includes(String(featured).toLowerCase())) {
        where.push('p.featured = 1');
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const sortSql = {
        newest: 'ORDER BY p.id DESC',
        price_asc: 'ORDER BY p.price_cents ASC, p.id ASC',
        price_desc: 'ORDER BY p.price_cents DESC, p.id ASC',
        name_asc: 'ORDER BY p.name COLLATE NOCASE ASC',
    }[sort && PRODUCT_SORTS.includes(sort) ? sort : 'newest'];

    const limitRaw = Number(req.query.limit);
    const limit = Number.isInteger(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 50) : 12;
    const pageRaw = Number(req.query.page);
    const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;

    const totalRow = getSql(
        `SELECT COUNT(*) AS total FROM products p LEFT JOIN categories c ON c.id = p.category_id ${whereSql}`,
        params
    );
    const items = allSql(
        `${PRODUCT_SELECT} ${whereSql} ${sortSql} LIMIT ? OFFSET ?`,
        [...params, limit, (page - 1) * limit]
    );

    res.json({
        items,
        total: totalRow.total,
        page,
        pages: Math.max(1, Math.ceil(totalRow.total / limit)),
        limit,
    });
});

// @route  GET /api/products/:slug
// @access Public
router.get('/:slug', (req, res) => {
    const product = getSql(`${PRODUCT_SELECT} WHERE p.slug = ?`, [req.params.slug]);
    if (!product) throw new ApiError(404, 'Product not found');
    res.json(product);
});

// @route  POST /api/products
// @access Admin
router.post('/', requireAuth, requireAdmin, (req, res) => {
    const body = req.body || {};
    const error = validateProduct(body);
    if (error) throw new ApiError(400, error);

    const slug = asString(body.slug);
    if (getSql('SELECT id FROM products WHERE slug = ?', [slug])) {
        throw new ApiError(409, 'A product with this slug already exists');
    }
    const category = getSql('SELECT id FROM categories WHERE id = ?', [body.category_id]);
    if (!category) throw new ApiError(400, 'Selected category does not exist');

    const result = runSql(
        `INSERT INTO products (name, slug, brand, description, price_cents, stock, image_url, category_id, featured)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            asString(body.name),
            slug,
            asString(body.brand),
            asString(body.description),
            body.price_cents,
            body.stock,
            asString(body.image_url) || '/products/placeholder.svg',
            body.category_id,
            body.featured ? 1 : 0,
        ]
    );
    res.status(201).json(getSql(`${PRODUCT_SELECT} WHERE p.id = ?`, [result.lastInsertRowid]));
});

// @route  PUT /api/products/:id
// @access Admin
router.put('/:id', requireAuth, requireAdmin, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw new ApiError(400, 'Invalid product id');
    const existing = getSql('SELECT * FROM products WHERE id = ?', [id]);
    if (!existing) throw new ApiError(404, 'Product not found');

    const body = { ...existing, ...(req.body || {}) };
    const error = validateProduct(body, { partial: false });
    if (error) throw new ApiError(400, error);

    const slug = asString(body.slug);
    const slugOwner = getSql('SELECT id FROM products WHERE slug = ?', [slug]);
    if (slugOwner && slugOwner.id !== id) {
        throw new ApiError(409, 'A product with this slug already exists');
    }
    const categoryId = Number(body.category_id);
    if (!getSql('SELECT id FROM categories WHERE id = ?', [categoryId])) {
        throw new ApiError(400, 'Selected category does not exist');
    }

    runSql(
        `UPDATE products
         SET name = ?, slug = ?, brand = ?, description = ?, price_cents = ?, stock = ?,
             image_url = ?, category_id = ?, featured = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
            asString(body.name),
            slug,
            asString(body.brand),
            asString(body.description),
            Number(body.price_cents),
            Number(body.stock),
            asString(body.image_url) || '/products/placeholder.svg',
            categoryId,
            body.featured ? 1 : 0,
            id,
        ]
    );
    res.json(getSql(`${PRODUCT_SELECT} WHERE p.id = ?`, [id]));
});

// @route  DELETE /api/products/:id
// @desc   Order history is preserved (order_items.product_id -> NULL)
// @access Admin
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw new ApiError(400, 'Invalid product id');
    if (!getSql('SELECT id FROM products WHERE id = ?', [id])) {
        throw new ApiError(404, 'Product not found');
    }
    runSql('DELETE FROM products WHERE id = ?', [id]);
    res.json({ message: 'Product removed' });
});

module.exports = router;
