// ShopSphere - centralized error handling
//
// ApiError carries an HTTP status; anything else reaching the final
// middleware is treated as unexpected (logged, generic message sent).

class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

// Catch-all for unmatched API routes (mounted after all routers).
const notFound = (req, res) => {
    res.status(404).json({ message: `Not found: ${req.method} ${req.originalUrl}` });
};

// Final error middleware. Express 5 forwards rejected async handlers
// here automatically.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    if (err instanceof ApiError) {
        return res.status(err.status).json({ message: err.message });
    }
    if (err && err.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'Request body must be valid JSON' });
    }
    if (err && err.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Request body is too large' });
    }
    console.error('[error]', err);
    res.status(500).json({ message: 'Internal server error' });
};

module.exports = { ApiError, notFound, errorHandler };
