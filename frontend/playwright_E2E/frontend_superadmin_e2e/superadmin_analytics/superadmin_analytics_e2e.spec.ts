import { expect, test } from '@playwright/test';

const route = '/frontend_superadmin/superadmin_analytics/analytics_dashboard';
const readyId = 'superadmin_analytics-superadmin-analytics-main-page-ready';
const controlId =
  'superadmin_analytics-superadmin-analytics-date-filter-dropdown-filter-dropdown-SearchableDropdown-59';
const viewportSizes = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'desktop-1280', width: 1280, height: 800 },
] as const;

test.describe('Superadmin Revenue Analytics — feature-specific E2E', () => {
  test.skip(
    !process.env.E2E_STORAGE_STATE && process.env.E2E_AUTH_SETUP !== 'true',
    'Provide authenticated host session',
  );

  test('renders the owning analytics surface without client or Next.js errors across viewports', async ({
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

  test('verifies the feature-owned date-range selector control', async ({ page }) => {
    await page.goto(route);
    await expect(page.getByTestId(readyId)).toBeVisible();
    await expect(page.getByTestId(controlId)).toBeVisible();
  });
});
