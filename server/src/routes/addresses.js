// ShopSphere - saved shipping addresses (authenticated users only)
//
// Every query is scoped to req.user.id. Order rows keep their own
// shipping snapshot, so editing or deleting an address never rewrites
// order history.

const express = require('express');
const { getDb, allSql, getSql } = require('../db');
const { ApiError } = require('../middleware/errors');
const { requireAuth } = require('../middleware/auth');
const { asString, parseId, validateAddress } = require('../utils/validate');

const router = express.Router();

router.use(requireAuth);

const ADDRESS_SELECT = `SELECT id, user_id, label, full_name, line1, line2, city,
                              postal_code, country, phone, is_default, created_at, updated_at
                       FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`;

const ownedAddress = (userId, id) =>
    getSql('SELECT * FROM addresses WHERE id = ? AND user_id = ?', [id, userId]);

// Explicit whitelist: never copy arbitrary request keys into the UPDATE.
const addressValues = (body, existing = {}) => ({
    label: body.label !== undefined ? asString(body.label) || 'Home' : existing.label || 'Home',
    full_name: body.full_name !== undefined ? asString(body.full_name) : existing.full_name,
    line1: body.line1 !== undefined ? asString(body.line1) : existing.line1,
    line2: body.line2 !== undefined ? asString(body.line2) : existing.line2 || '',
    city: body.city !== undefined ? asString(body.city) : existing.city,
    postal_code: body.postal_code !== undefined ? asString(body.postal_code) : existing.postal_code,
    country: body.country !== undefined ? asString(body.country) : existing.country,
    phone: body.phone !== undefined ? asString(body.phone) : existing.phone || '',
});

// @route  GET /api/addresses
router.get('/', (req, res) => {
    res.json({ items: allSql(ADDRESS_SELECT, [req.user.id]) });
});

// @route  POST /api/addresses
router.post('/', (req, res) => {
    const body = req.body || {};
    const error = validateAddress(body);
    if (error) throw new ApiError(400, error);

    const values = addressValues(body);
    const userId = req.user.id;
    const wantsDefault = body.is_default === true || body.is_default === 1;

    const create = getDb().transaction(() => {
        const isFirst = !getSql('SELECT id FROM addresses WHERE user_id = ?', [userId]);
        if (wantsDefault || isFirst) {
            getDb()
                .prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?')
                .run(userId);
        }
        const result = getDb()
            .prepare(
                `INSERT INTO addresses
                 (user_id, label, full_name, line1, line2, city, postal_code, country, phone, is_default)
                 VALUES (@user_id, @label, @full_name, @line1, @line2, @city,
                         @postal_code, @country, @phone, @is_default)`
            )
            .run({ ...values, user_id: userId, is_default: wantsDefault || isFirst ? 1 : 0 });
        return result.lastInsertRowid;
    });

    const id = create();
    res.status(201).json(getSql('SELECT * FROM addresses WHERE id = ?', [id]));
});

// @route  PUT /api/addresses/:id
router.put('/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw new ApiError(400, 'Invalid address id');
    const existing = ownedAddress(req.user.id, id);
    if (!existing) throw new ApiError(404, 'Address not found');

    const body = req.body || {};
    const merged = { ...existing, ...body };
    const error = validateAddress(merged);
    if (error) throw new ApiError(400, error);

    const values = addressValues(body, existing);
    const wantsDefault = body.is_default === true || body.is_default === 1;

    const update = getDb().transaction(() => {
        if (wantsDefault) {
            getDb()
                .prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?')
                .run(req.user.id);
        }
        getDb()
            .prepare(
                `UPDATE addresses SET label = @label, full_name = @full_name, line1 = @line1,
                 line2 = @line2, city = @city, postal_code = @postal_code, country = @country,
                 phone = @phone, is_default = @is_default, updated_at = CURRENT_TIMESTAMP
                 WHERE id = @id AND user_id = @user_id`
            )
            .run({
                ...values,
                is_default: wantsDefault ? 1 : existing.is_default,
                id,
                user_id: req.user.id,
            });
    });
    update();
    res.json(ownedAddress(req.user.id, id));
});

// @route  DELETE /api/addresses/:id
router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw new ApiError(400, 'Invalid address id');
    const existing = ownedAddress(req.user.id, id);
    if (!existing) throw new ApiError(404, 'Address not found');

    const remove = getDb().transaction(() => {
        getDb().prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(id, req.user.id);
        if (existing.is_default) {
            const next = getSql(
                'SELECT id FROM addresses WHERE user_id = ? ORDER BY id DESC LIMIT 1',
                [req.user.id]
            );
            if (next) {
                getDb().prepare('UPDATE addresses SET is_default = 1 WHERE id = ?').run(next.id);
            }
        }
    });
    remove();
    res.json({ message: 'Address removed' });
});

module.exports = router;
