// ShopSphere - fixed-window rate limiter for authentication endpoints
//
// In-memory per-IP + per-endpoint counters (no external dependency).
// A lightweight brute-force speed bump, not a distributed protection
// layer. Tests disable it by default for deterministic assertions; set
// RATE_LIMIT_ENABLED=true to exercise the 429 path.

const WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000;
const DEFAULT_MAX_ATTEMPTS = 10;

const hits = new Map(); // "ip:endpoint" -> { count, windowStart }

const enabled = () =>
    process.env.NODE_ENV !== 'test' || process.env.RATE_LIMIT_ENABLED === 'true';

const rateLimitAuth = (req, res, next) => {
    if (!enabled()) return next();

    const now = Date.now();
    // Register and login are counted separately: spending the budget on
    // one endpoint must not block or weaken the other.
    const key = `${req.ip || 'unknown'}:${req.baseUrl}${req.path}`;
    let entry = hits.get(key);
    if (!entry || now - entry.windowStart > WINDOW_MS) {
        entry = { count: 0, windowStart: now };
        hits.set(key, entry);
    }
    entry.count += 1;
    const configured = Number(process.env.RATE_LIMIT_MAX);
    const max =
        Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_MAX_ATTEMPTS;
    if (entry.count > max) {
        return res.status(429).json({
            message: 'Too many attempts. Please wait a few minutes and try again.',
        });
    }
    next();
};

// Test-only helper: clears counters and timers between suites.
const resetRateLimits = () => hits.clear();

const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
        if (now - entry.windowStart > WINDOW_MS) hits.delete(key);
    }
}, WINDOW_MS);
if (cleanupTimer.unref) cleanupTimer.unref();

module.exports = { rateLimitAuth, resetRateLimits };
