import { expect, test } from '@playwright/test';

const route = '/frontend_superadmin/superadmin_affiliates/affiliates_management';
const readyId = 'superadmin_affiliates-superadmin-affiliates-main-page-ready';
const controlId = 'superadmin_affiliates-superadmin-affiliates-header-affiliates-header-filter-1';
const viewportSizes = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'desktop-1280', width: 1280, height: 800 },
] as const;

test.describe('Superadmin Affiliates Management — feature-specific E2E', () => {
  test.skip(
    !process.env.E2E_STORAGE_STATE && process.env.E2E_AUTH_SETUP !== 'true',
    'Provide authenticated host session',
  );

  test('renders the owning feature surface without client or Next.js errors across mobile and desktop viewports', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    for (const viewport of viewportSizes) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(route);
      await expect(page.getByTestId(readyId)).toBeVisible();
      await expect(page.locator('nextjs-portal')).toHaveCount(0);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Unexpected horizontal overflow at ${viewport.name}`).toBe(false);
    }

    expect(pageErrors).toEqual([]);
  });

  test('verifies the feature-owned search filter input on live host', async ({ page }) => {
    await page.goto(route);
    await expect(page.getByTestId(readyId)).toBeVisible();
    const control = page.getByTestId(controlId);
    await expect(control).toBeVisible();
    await control.fill('e2e-filter-value');
    await expect(control).toHaveValue('e2e-filter-value');
  });
});
