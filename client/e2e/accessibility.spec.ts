// Automated WCAG checks with axe-core. Kept in the E2E project so the
// running application - not just its markup - is audited.

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const publicPages: Array<[string, string]> = [
    ['/', 'homepage'],
    ['/products', 'catalog'],
    ['/product/keystone-wireless-headphones', 'product detail'],
    ['/login', 'login'],
    ['/register', 'register'],
];

for (const [path, name] of publicPages) {
    test(`axe audit: ${name}`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator('h1').first()).toBeVisible();
        const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();
        if (results.violations.length) {
            console.log(
                `AXE ${name}:`,
                JSON.stringify(
                    results.violations.map((v) => ({
                        id: v.id,
                        impact: v.impact,
                        nodes: v.nodes.map((n) => n.target),
                    })),
                    null,
                    2
                )
            );
        }
        expect(results.violations).toEqual([]);
    });
}

const privatePages: Array<[string, string, string]> = [
    ['/profile', 'profile', 'customer'],
    ['/wishlist', 'wishlist', 'customer'],
    ['/cart', 'cart', 'customer'],
    ['/checkout', 'checkout', 'customer'],
    ['/admin', 'admin dashboard', 'admin'],
    ['/admin/products', 'admin products', 'admin'],
    ['/admin/orders', 'admin orders', 'admin'],
];

for (const [path, name, role] of privatePages) {
    test(`axe audit: ${name}`, async ({ page, request }) => {
        const credentials =
            role === 'admin'
                ? { email: 'admin@shopsphere.dev', password: 'admin123' }
                : { email: 'demo@shopsphere.dev', password: 'demo123' };
        const response = await request.post('/api/auth/login', { data: credentials });
        expect(response.ok()).toBeTruthy();
        const token = (await response.json()).token;
        await page.addInitScript((value) => {
            localStorage.setItem('shopsphere_token', value);
        }, token);
        await page.goto(path);
        await expect(page.locator('h1').first()).toBeVisible();
        const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();
        if (results.violations.length) {
            console.log(
                `AXE ${name}:`,
                JSON.stringify(
                    results.violations.map((v) => ({
                        id: v.id,
                        impact: v.impact,
                        nodes: v.nodes.map((n) => n.target),
                    })),
                    null,
                    2
                )
            );
        }
        expect(results.violations).toEqual([]);
    });
}
