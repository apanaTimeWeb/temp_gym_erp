import { expect, test } from '@playwright/test';

// Requires an authenticated, integrated host environment. No mock backend contract invented.
const route = '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes';

test.describe('superadmin_platform_configuration_release_notes: independent feature route', () => {
  test.skip(!process.env.E2E_STORAGE_STATE && process.env.E2E_AUTH_SETUP !== 'true', 'Provide authenticated host session');

  test('loads the own route without client-side exceptions', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(route);
    await expect(page).toHaveURL(new RegExp('superadmin_platform_configuration/platform_configuration_release_notes'));
    await expect(page.locator('main, [role="main"]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('shows the independently owned feature surface', async ({ page }) => {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: /./ }).first()).toBeVisible();
  });

  test('renders mobile viewport at 375x812 without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(hasOverflow).toBe(false);
  });
});
