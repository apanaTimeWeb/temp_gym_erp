import { expect, test } from '@playwright/test';

// Requires an authenticated, integrated host environment. No mock backend contract invented.
const route = '/frontend_superadmin/superadmin_account/account_security';
const viewportSizes = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'desktop-1280', width: 1280, height: 800 },
] as const;

test.describe('superadmin_account_security: independent feature route', () => {
  test.skip(
    !process.env.E2E_STORAGE_STATE && process.env.E2E_AUTH_SETUP !== 'true',
    'Provide authenticated host session',
  );

  test('loads the own route without client-side exceptions', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(route);
    await expect(page).toHaveURL(new RegExp('superadmin_account/account_security'));
    await expect(page.locator('main, [role="main"]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('shows semantic security controls without horizontal overflow across 320px and 1280px', async ({ page }) => {
    for (const viewport of viewportSizes) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('link', { name: /./ }).first()).toBeVisible();
      await expect(page.getByTestId('superadmin_account_security-password-form')).toBeVisible();
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Unexpected horizontal overflow at ${viewport.name}`).toBe(false);
    }
  });
});
