// Reset the E2E database before the Playwright servers start.
// This script NEVER touches the development database.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const serverDir = path.join(root, 'server');
const dbPath = path.join(serverDir, 'shopsphere_e2e.db');

for (const suffix of ['', '-wal', '-shm', '-journal']) {
    fs.rmSync(`${dbPath}${suffix}`, { force: true });
}

const env = {
    ...process.env,
    NODE_ENV: 'test',
    DB_PATH: dbPath,
    JWT_SECRET: 'shopsphere_e2e_secret_at_least_32_chars',
    JWT_EXPIRES_IN: '1h',
    ADMIN_EMAIL: 'admin@shopsphere.dev',
    ADMIN_PASSWORD: 'admin123',
    ADMIN_NAME: 'Store Administrator',
};

for (const script of ['src/seed.js', 'src/create-admin.js']) {
    execFileSync(process.execPath, [script], { cwd: serverDir, env, stdio: 'inherit' });
}

console.log('E2E database ready:', dbPath);
