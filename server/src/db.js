// ShopSphere - SQLite database layer (better-sqlite3, synchronous)
//
// - initDb() is idempotent: safe to call from the app factory, seed
//   scripts, and test helpers.
// - Foreign keys are enabled per connection (SQLite defaults to OFF).
// - The connection is parked on globalThis so Jest's per-file module
//   registry never leaks file handles between test files.

const fs = require('fs');
const path = require('path');
const sqlite3 = require('better-sqlite3');
require('dotenv').config();

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

const initDb = () => {
    if (globalThis.__shopsphere_db) {
        return globalThis.__shopsphere_db;
    }
    const dbPath = process.env.DB_PATH || './shopsphere.db';
    try {
        const db = new sqlite3(dbPath);
        db.pragma('foreign_keys = ON');
        db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
        migrate(db);
        globalThis.__shopsphere_db = db;
        return db;
    } catch (err) {
        console.error('SQLite initialization error:', err);
        throw err;
    }
};

// Additive, idempotent migrations for databases created by earlier
// versions of the app. CREATE TABLE IF NOT EXISTS cannot alter a table
// that already exists, so columns are checked explicitly.
const migrate = (db) => {
    for (const table of ['products', 'categories']) {
        const columns = db.prepare(`PRAGMA table_info(${table})`).all();
        if (!columns.some((column) => column.name === 'updated_at')) {
            // SQLite forbids a non-constant DEFAULT in ALTER TABLE.
            db.exec(`ALTER TABLE ${table} ADD COLUMN updated_at TIMESTAMP`);
            db.exec(`UPDATE ${table} SET updated_at = created_at WHERE updated_at IS NULL`);
        }
    }
};

const getDb = () => {
    if (!globalThis.__shopsphere_db) {
        throw new Error('Database not initialized - call initDb() first');
    }
    return globalThis.__shopsphere_db;
};

// Close and forget the connection (used by test teardown).
const closeDb = () => {
    const db = globalThis.__shopsphere_db;
    if (db) {
        try {
            db.close();
        } catch {
            // already closed - ignore
        }
        globalThis.__shopsphere_db = null;
    }
};

const runSql = (sql, params = []) => getDb().prepare(sql).run(params);
const allSql = (sql, params = []) => getDb().prepare(sql).all(params);
const getSql = (sql, params = []) => getDb().prepare(sql).get(params);

module.exports = { initDb, getDb, closeDb, runSql, allSql, getSql };
