// ShopSphere - authentication & role middleware
//
// JWT bearer tokens are verified, then the user is re-read from the
// database on every request so role changes and deletions take effect
// immediately (tokens are never trusted on their own).

const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');
const { getSql } = require('../db');
const { ApiError } = require('./errors');

const extractToken = (req) => {
    const header = req.headers.authorization || '';
    return header.startsWith('Bearer ') ? header.slice(7) : null;
};

const requireAuth = (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
        return next(new ApiError(401, 'Please sign in to continue'));
    }
    let payload;
    try {
        payload = jwt.verify(token, JWT_SECRET);
    } catch {
        return next(new ApiError(401, 'Your session has expired. Please sign in again.'));
    }
    const user = getSql(
        'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
        [payload.id]
    );
    if (!user) {
        return next(new ApiError(401, 'Your account no longer exists'));
    }
    req.user = user;
    next();
};

const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return next(new ApiError(403, 'Administrator access required'));
    }
    next();
};

module.exports = { requireAuth, requireAdmin };
