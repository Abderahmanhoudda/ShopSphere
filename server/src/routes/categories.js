// ShopSphere - category routes
// Public list (with product counts) + admin CRUD.

const express = require('express');
const { runSql, allSql, getSql } = require('../db');
const { ApiError } = require('../middleware/errors');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { asString, parseId, validateCategory } = require('../utils/validate');

const router = express.Router();

// @route  GET /api/categories
// @desc   All categories with their product counts
// @access Public
router.get('/', (req, res) => {
    const items = allSql(`
        SELECT c.id, c.name, c.slug, c.description,
               COUNT(p.id) AS product_count
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.id
        GROUP BY c.id
        ORDER BY c.name COLLATE NOCASE ASC
    `);
    res.json({ items });
});

// @route  POST /api/categories
// @access Admin
router.post('/', requireAuth, requireAdmin, (req, res) => {
    const body = req.body || {};
    const error = validateCategory(body);
    if (error) throw new ApiError(400, error);

    const slug = asString(body.slug);
    if (getSql('SELECT id FROM categories WHERE slug = ?', [slug])) {
        throw new ApiError(409, 'A category with this slug already exists');
    }
    const name = asString(body.name);
    if (getSql('SELECT id FROM categories WHERE name = ?', [name])) {
        throw new ApiError(409, 'A category with this name already exists');
    }

    const result = runSql('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)', [
        name,
        slug,
        asString(body.description),
    ]);
    res.status(201).json(getSql('SELECT * FROM categories WHERE id = ?', [result.lastInsertRowid]));
});

// @route  PUT /api/categories/:id
// @access Admin
router.put('/:id', requireAuth, requireAdmin, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw new ApiError(400, 'Invalid category id');
    const existing = getSql('SELECT * FROM categories WHERE id = ?', [id]);
    if (!existing) throw new ApiError(404, 'Category not found');

    const body = { ...existing, ...(req.body || {}) };
    const error = validateCategory(body);
    if (error) throw new ApiError(400, error);

    const slug = asString(body.slug);
    const slugOwner = getSql('SELECT id FROM categories WHERE slug = ?', [slug]);
    if (slugOwner && slugOwner.id !== id) {
        throw new ApiError(409, 'A category with this slug already exists');
    }
    const name = asString(body.name);
    const nameOwner = getSql('SELECT id FROM categories WHERE name = ?', [name]);
    if (nameOwner && nameOwner.id !== id) {
        throw new ApiError(409, 'A category with this name already exists');
    }

    runSql('UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?', [
        name,
        slug,
        asString(body.description),
        id,
    ]);
    res.json(getSql('SELECT * FROM categories WHERE id = ?', [id]));
});

// @route  DELETE /api/categories/:id
// @desc   Blocked while products still reference the category
// @access Admin
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw new ApiError(400, 'Invalid category id');
    if (!getSql('SELECT id FROM categories WHERE id = ?', [id])) {
        throw new ApiError(404, 'Category not found');
    }
    const inUse = getSql('SELECT COUNT(*) AS count FROM products WHERE category_id = ?', [id]);
    if (inUse.count > 0) {
        throw new ApiError(409, `Cannot delete: ${inUse.count} product(s) still use this category`);
    }
    runSql('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ message: 'Category removed' });
});

module.exports = router;
