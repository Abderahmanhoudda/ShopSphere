// Jest setup - runs before any test module is loaded.
// Points the app at an isolated test database and pins secrets so the
// suite never touches the development database or real config.

process.env.NODE_ENV = 'test';
process.env.DB_PATH = './shopsphere_test.db';
process.env.JWT_SECRET = 'shopsphere_test_secret';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_ORIGINS = 'http://localhost:5174';
