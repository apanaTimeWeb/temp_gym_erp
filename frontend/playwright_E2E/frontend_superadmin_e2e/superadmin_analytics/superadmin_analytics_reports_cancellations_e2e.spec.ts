import { expect, test } from '@playwright/test';

const route = '/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations';
const viewportSizes = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'desktop-1280', width: 1280, height: 800 },
] as const;

test.describe('superadmin_analytics_reports_cancellations: independent feature route', () => {
  test.skip(
    !process.env.E2E_STORAGE_STATE && process.env.E2E_AUTH_SETUP !== 'true',
    'Provide authenticated host session',
  );

  test('loads the cancellations report route without client-side exceptions', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(route);
    await expect(page).toHaveURL(new RegExp('superadmin_analytics/analytics_reports_cancellations'));
    await expect(page.getByTestId('analytics_reports_cancellations-main-ready')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('renders semantic headings, filter controls, and zero overflow across 320px and 1280px', async ({
    page,
  }) => {
    for (const viewport of viewportSizes) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByTestId('analytics_reports_cancellations-search-input')).toBeVisible();
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Unexpected horizontal overflow at ${viewport.name}`).toBe(false);
    }
  });
});
