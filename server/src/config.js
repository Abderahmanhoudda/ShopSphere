// ShopSphere - runtime configuration (single source of truth for env vars)
//
// dotenv loads server/.env if present. Existing environment variables
// always win (tests set theirs in setup files before this loads).

require('dotenv').config();

const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PRODUCTION = NODE_ENV === 'production';
// A fixed fallback exists ONLY for automated tests. All real environments
// must supply their own strong secret; there is no safe default.
const IS_TEST = NODE_ENV === 'test';
const DEV_SECRET = 'shopsphere_dev_secret_change_me';
const JWT_SECRET = process.env.JWT_SECRET || (IS_TEST ? DEV_SECRET : '');

if (!IS_TEST && JWT_SECRET.length < 32) {
    throw new Error(
        '[security] JWT_SECRET must be set to a random value of at least 32 characters. ' +
        'Copy server/.env.example to server/.env before running the server.'
    );
}

const CLIENT_ORIGINS = (
    process.env.CLIENT_ORIGINS || 'http://localhost:5174,http://localhost:4173'
)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const PORT = Number(process.env.PORT) || 5001;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

// Demo storefront shipping policy (sample data, clearly documented):
// flat $5.99 shipping, free when the subtotal reaches $50.00.
const SHIPPING_FLAT_CENTS = 599;
const FREE_SHIPPING_THRESHOLD_CENTS = 5000;

module.exports = {
    JWT_SECRET,
    JWT_EXPIRES_IN,
    CLIENT_ORIGINS,
    PORT,
    SHIPPING_FLAT_CENTS,
    FREE_SHIPPING_THRESHOLD_CENTS,
};
