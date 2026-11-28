// ShopSphere E2E journeys. Runs against an isolated database seeded by
// e2e/setup-db.cjs; screenshots are written to shopsphere/screenshots/.

import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const specDir = path.dirname(fileURLToPath(import.meta.url));
const shotDir = path.resolve(specDir, '../../screenshots');
fs.mkdirSync(shotDir, { recursive: true });
const shot = (name: string) => path.join(shotDir, name);

const desktopOnly = () => test.skip(test.info().project.name !== 'desktop', 'Desktop-only journey');

// Full-page screenshots capture the whole document, but lazy images below
// the fold are only fetched when scrolled into view. Walk the page first.
async function revealImages(page: Page) {
    await page.evaluate(async () => {
        // Force lazy images to fetch before a full-page capture.
        document.querySelectorAll('img[loading="lazy"]').forEach((img) => {
            img.setAttribute('loading', 'eager');
        });
        const step = Math.max(400, window.innerHeight - 100);
        for (let y = 0; y < document.body.scrollHeight; y += step) {
            window.scrollTo(0, y);
            await new Promise((done) => setTimeout(done, 60));
        }
        window.scrollTo(0, 0);
        await Promise.all(
            Array.from(document.images).map((img) =>
                img.complete
                    ? Promise.resolve()
                    : new Promise((done) => {
                          img.addEventListener('load', done, { once: true });
                          img.addEventListener('error', done, { once: true });
                          setTimeout(done, 2000);
                      })
            )
        );
    });
    await page.waitForTimeout(150);
}

async function capture(page: Page, name: string) {
    // Transient toasts are part of the UX, not the page composition.
    await page
        .locator('.toast-region .toast')
        .first()
        .waitFor({ state: 'detached', timeout: 4000 })
        .catch(() => {});
    await revealImages(page);
    await page.screenshot({ path: shot(name), fullPage: true });
}

async function register(page: Page, email: string) {
    await page.goto('/register');
    await page.getByLabel('Full name').fill('E2E Shopper');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill('password123');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/$/);
}

async function login(page: Page, email: string, password: string) {
    await page.goto('/login');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/$/);
}

test.describe('storefront journeys', () => {
    test('homepage renders the hero, categories and featured products', async ({ page }) => {
        desktopOnly();
        await page.goto('/');
        await expect(page.getByRole('heading', { name: /Everyday essentials/ })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Shop by category' })).toBeVisible();
        await expect(page.locator('.product-card').first()).toBeVisible();
        // Every product image must actually load (no broken-image placeholders).
        const broken = await page.locator('img').evaluateAll((images) =>
            images
                .filter((img) => img.complete && img.naturalWidth === 0)
                .map((img) => img.src)
        );
        expect(broken).toEqual([]);
        await capture(page, '01-homepage.png');
        const unloaded = await page.locator('img').evaluateAll((images) =>
            images
                .filter((img) => !img.complete || img.naturalWidth === 0)
                .map((img) => img.src)
        );
        expect(unloaded).toEqual([]);
    });

    test('browse, search and open product details', async ({ page }) => {
        desktopOnly();
        await page.goto('/');
        await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Shop' }).click();
        await expect(page).toHaveURL(/\/products/);
        await expect(page.locator('.product-card').first()).toBeVisible();
        await capture(page, '02-product-listing.png');

        await page.getByLabel('Search products').first().fill('headphones');
        await page.getByRole('button', { name: 'Search' }).first().click();
        await expect(page).toHaveURL(/q=headphones/);
        const result = page.getByRole('link', { name: 'Keystone Wireless Headphones' }).first();
        await expect(result).toBeVisible();

        await result.click();
        await expect(page.getByRole('heading', { name: 'Keystone Wireless Headphones' })).toBeVisible();
        await expect(page.getByText(/In stock/)).toBeVisible();
        await capture(page, '03-product-details.png');
    });

    test('register, manage cart, complete demo checkout and view order history', async ({ page }) => {
        desktopOnly();
        const email = `e2e-${Date.now()}@example.test`;
        await register(page, email);

        await page.goto('/product/keystone-wireless-headphones');
        await page.getByRole('button', { name: 'Increase quantity' }).click();
        await expect(page.getByRole('group', { name: 'Quantity to add' })).toContainText('2');
        // The first button is the main detail action; later ones are
        // "you may also like" cards further down the page.
        await page.getByRole('button', { name: 'Add to cart' }).first().click();
        await expect(page.getByRole('link', { name: /Shopping cart, 2 items/ })).toBeVisible();

        await page.getByRole('link', { name: /Shopping cart/ }).click();
        await expect(page).toHaveURL(/\/cart$/);
        await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible();
        await capture(page, '04-shopping-cart.png');

        // Change quantity from the cart and confirm the total updates.
        await page.getByRole('button', { name: 'Increase quantity' }).click();
        await expect(page.getByTestId('cart-subtotal')).toHaveText('$267.00');
        await page.getByRole('button', { name: 'Proceed to checkout' }).click();

        await expect(page).toHaveURL(/\/checkout$/);
        await expect(page.getByText('This is a demo checkout.')).toBeVisible();
        await capture(page, '05-checkout.png');

        await page.getByLabel('Street address').fill('42 Sample Street');
        await page.getByLabel('City').fill('Springfield');
        await page.getByLabel('Postal code').fill('12345');
        await page.getByLabel('Country').fill('USA');
        await page.getByRole('button', { name: /Place demo order/ }).click();

        await expect(page).toHaveURL(/\/checkout\/success\/\d+$/);
        await expect(page.getByText(/demo/i).first()).toBeVisible();

        await page.goto('/orders');
        await expect(page.getByRole('heading', { name: 'Your orders' })).toBeVisible();
        await expect(page.locator('a[href^="/orders/"]').first()).toBeVisible();
        await capture(page, '06-order-history.png');
    });

    test('admin dashboard manages products and order status', async ({ page, request }) => {
        desktopOnly();
        // Create an order through the API so this journey never depends on
        // another test having run first.
        const customer = await request.post('/api/auth/register', {
            data: {
                name: 'Order Fixture',
                email: `e2e-order-${Date.now()}@example.test`,
                password: 'password123',
            },
        });
        expect(customer.ok()).toBeTruthy();
        const auth = await customer.json();
        const headers = { Authorization: `Bearer ${auth.token}` };
        const catalog = await (await request.get('/api/products?q=headphones&limit=1')).json();
        const added = await request.post('/api/cart', {
            headers,
            data: { product_id: catalog.items[0].id, quantity: 1 },
        });
        if (!added.ok()) {
            throw new Error(`Cart fixture failed: ${added.status()} ${await added.text()}`);
        }
        const placed = await request.post('/api/orders', {
            headers,
            data: {
                shipping: {
                    name: 'Order Fixture',
                    email: 'fixture@example.test',
                    address: '1 Fixture Lane',
                    city: 'Springfield',
                    postal: '12345',
                    country: 'USA',
                    phone: '',
                },
            },
        });
        if (!placed.ok()) {
            throw new Error(`Order fixture failed: ${placed.status()} ${await placed.text()}`);
        }

        await login(page, 'admin@shopsphere.dev', 'admin123');
        await page.goto('/admin');
        await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
        await capture(page, '07-admin-dashboard.png');

        await page.goto('/admin/products/new');
        const slug = `e2e-product-${Date.now()}`;
        await page.getByLabel('Product name').fill('E2E Field Notebook');
        await page.getByLabel('URL slug').fill(slug);
        await page.getByLabel('Description').fill('A pocket notebook used by the E2E suite.');
        await page.getByLabel('Category').selectOption({ label: 'Accessories' });
        await page.getByLabel('Price (USD)').fill('12.50');
        await page.getByLabel('Stock units').fill('9');
        await page.getByRole('button', { name: 'Create product' }).click();
        await expect(page).toHaveURL(/\/admin\/products$/);
        const productRow = page.locator('.table--admin tbody tr').filter({
            has: page.getByText('E2E Field Notebook', { exact: true }),
        });
        await expect(productRow).toHaveCount(1);
        await expect(productRow).toBeVisible();
        await expect(productRow.locator('.table-product__name')).toHaveText('E2E Field Notebook');

        await page.goto('/admin/orders');
        await expect(page.getByRole('heading', { name: 'Orders' })).toBeVisible();
        const statusSelect = page.locator('select[id^="status-"]').first();
        await expect(statusSelect).toBeVisible();
        await statusSelect.selectOption('processing');
        await expect(statusSelect).toHaveValue('processing');
        await capture(page, '08-admin-orders.png');
    });
});

test.describe('accessibility & interaction', () => {
    test('keyboard focus is visible and reduced motion is honoured', async ({ page }) => {
        desktopOnly();
        await page.goto('/');
        await page.keyboard.press('Tab');
        const focus = await page.evaluate(() => {
            const el = document.activeElement;
            const style = el ? getComputedStyle(el) : null;
            return {
                tag: el?.tagName || '',
                width: style?.outlineWidth || '0px',
                style: style?.outlineStyle || 'none',
            };
        });
        expect(focus.tag).toBe('A');
        expect(focus.style).not.toBe('none');
        expect(focus.width).not.toBe('0px');

        await page.emulateMedia({ reducedMotion: 'reduce' });
        const duration = await page.evaluate(() => {
            const button = document.querySelector('.btn') as HTMLElement | null;
            return button ? getComputedStyle(button).transitionDuration : '';
        });
        expect(duration).toMatch(/0\.01ms|1e-05s|0s/);
    });
});

test.describe('account & admin surfaces', () => {
    test('profile and wishlist render for a signed-in customer', async ({ page, request }) => {
        desktopOnly();
        const email = `e2e-account-${Date.now()}@example.test`;
        await register(page, email);

        await page.goto('/profile');
        await expect(page.getByRole('heading', { name: 'Your profile' })).toBeVisible();
        await capture(page, '10-profile.png');

        const created = await request.post('/api/auth/login', {
            data: { email, password: 'password123' },
        });
        const token = (await created.json()).token;
        const catalog = await (await request.get('/api/products?q=headphones&limit=1')).json();
        await request.post('/api/wishlist', {
            headers: { Authorization: `Bearer ${token}` },
            data: { product_id: catalog.items[0].id },
        });
        await page.goto('/wishlist');
        await expect(page.getByText('Keystone Wireless Headphones')).toBeVisible();
        await capture(page, '11-wishlist.png');
    });

    test('admin product management renders the catalog table', async ({ page }) => {
        desktopOnly();
        await login(page, 'admin@shopsphere.dev', 'admin123');
        await page.goto('/admin/products');
        await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
        await capture(page, '12-admin-products.png');
    });

    test('catalog adapts to a 768px tablet width', async ({ page }) => {
        desktopOnly();
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.goto('/products');
        await expect(page.locator('.product-card').first()).toBeVisible();
        await capture(page, '14-tablet-catalog.png');
    });
});

test.describe('mobile storefront', () => {
    test('homepage and navigation adapt to a phone viewport', async ({ page }) => {
        test.skip(test.info().project.name !== 'mobile', 'Mobile-only screenshot');
        await page.goto('/');
        await expect(page.getByRole('heading', { name: /Everyday essentials/ })).toBeVisible();
        await capture(page, '09-mobile-homepage.png');

        await page.getByRole('button', { name: 'Open menu' }).click();
        await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeVisible();
        await expect(
            page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'Shop', exact: true })
        ).toBeVisible();
    });

    test('catalog is usable at 375px', async ({ page }) => {
        test.skip(test.info().project.name !== 'mobile', 'Mobile-only screenshot');
        await page.goto('/products');
        await expect(page.locator('.product-card').first()).toBeVisible();
        // No horizontal overflow at phone width.
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth + 1
        );
        expect(overflow).toBe(false);
        await capture(page, '13-mobile-catalog.png');
    });
});
