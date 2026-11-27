// ShopSphere - authentication routes
// POST /api/auth/register | POST /api/auth/login | GET /api/auth/me | PUT /api/auth/me

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
const { runSql, getSql } = require('../db');
const { ApiError } = require('../middleware/errors');
const { requireAuth } = require('../middleware/auth');
const { rateLimitAuth } = require('../middleware/rateLimit');
const { asString, validateRegister, validateLogin } = require('../utils/validate');

const router = express.Router();

// Never expose the password hash (or role-less partials) to clients.
const publicUser = (row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    created_at: row.created_at,
});

const generateToken = (userId) =>
    jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

// @route  POST /api/auth/register
// @access Public
router.post('/register', rateLimitAuth, (req, res) => {
    const body = req.body || {};
    const error = validateRegister(body);
    if (error) throw new ApiError(400, error);

    const name = asString(body.name);
    const email = asString(body.email).toLowerCase();

    const existing = getSql('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
        throw new ApiError(409, 'An account with this email already exists');
    }

    const hash = bcrypt.hashSync(body.password, 10);
    let result;
    try {
        result = runSql('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [
            name,
            email,
            hash,
        ]);
    } catch (error) {
        // Two concurrent registrations can both pass the check above;
        // map the database constraint to the same 409 as a normal duplicate.
        if (String(error && error.code).startsWith('SQLITE_CONSTRAINT')) {
            throw new ApiError(409, 'An account with this email already exists');
        }
        throw error;
    }

    const user = publicUser(getSql('SELECT * FROM users WHERE id = ?', [result.lastInsertRowid]));
    res.status(201).json({ message: 'Account created', token: generateToken(user.id), user });
});

// @route  POST /api/auth/login
// @access Public
router.post('/login', rateLimitAuth, (req, res) => {
    const body = req.body || {};
    const error = validateLogin(body);
    if (error) throw new ApiError(400, error);

    const email = asString(body.email).toLowerCase();
    const row = getSql('SELECT * FROM users WHERE email = ?', [email]);

    // Same message for unknown email and bad password (no user enumeration).
    if (!row || !bcrypt.compareSync(body.password, row.password)) {
        throw new ApiError(401, 'Incorrect email or password');
    }

    res.json({ message: 'Signed in', token: generateToken(row.id), user: publicUser(row) });
});

// @route  GET /api/auth/me
// @access Private
router.get('/me', requireAuth, (req, res) => {
    res.json(req.user);
});

// @route  PUT /api/auth/me
// @desc   Update the signed-in user's display name
// @access Private
router.put('/me', requireAuth, (req, res) => {
    const name = asString((req.body || {}).name);
    if (name.length < 2 || name.length > 100) {
        throw new ApiError(400, 'Name must be between 2 and 100 characters');
    }
    runSql('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);
    res.json(getSql('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [req.user.id]));
});

module.exports = router;
