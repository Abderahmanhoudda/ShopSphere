// ShopSphere - Playwright configuration
// Playwright starts both servers against an isolated E2E database
// (server/shopsphere_e2e.db), created by e2e/setup-db.cjs before the run.

import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

// The system Chromium build cannot launch with Playwright's mobile device
// emulation flags, so the mobile project overrides only the viewport while
// keeping the desktop browser options (responsive CSS is what we verify).

const configDir = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(configDir, '../server');
const dbPath = path.join(serverDir, 'shopsphere_e2e.db');
const systemChromium =
    process.env.PLAYWRIGHT_CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);

const apiEnv = {
    NODE_ENV: 'test',
    DB_PATH: dbPath,
    JWT_SECRET: 'shopsphere_e2e_secret_at_least_32_chars',
    JWT_EXPIRES_IN: '1h',
    PORT: '5001',
    CLIENT_ORIGINS: 'http://localhost:5174',
};

export default defineConfig({
    testDir: './e2e',
    testMatch: '**/*.spec.ts',
    timeout: 60_000,
    expect: { timeout: 10_000 },
    fullyParallel: false,
    workers: 1, // serial: screenshots and database state must be deterministic
    retries: 0,
    reporter: [['list']],

    use: {
        baseURL: 'http://localhost:5174',
        screenshot: 'off',
        video: 'off',
        trace: 'off',
        launchOptions: {
            ...(systemChromium ? { executablePath: systemChromium } : {}),
            args: ['--disable-dev-shm-usage', '--no-sandbox'],
        },
    },

    projects: [
        {
            name: 'desktop',
            use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
        },
        {
            name: 'mobile',
            use: {
                ...devices['Desktop Chrome'],
                viewport: { width: 375, height: 812 },
            },
        },
    ],

    webServer: [
        {
            command: 'node index.js',
            cwd: serverDir,
            env: apiEnv,
            url: 'http://localhost:5001/api/health',
            reuseExistingServer: false,
            timeout: 30_000,
        },
        {
            command: 'npm run dev -- --host 127.0.0.1',
            cwd: configDir,
            url: 'http://localhost:5174',
            reuseExistingServer: false,
            timeout: 30_000,
        },
    ],
});
