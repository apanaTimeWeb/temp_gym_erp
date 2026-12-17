import { expect, test } from '@playwright/test';

const route = '/frontend_superadmin/superadmin_analytics/analytics_reports_health';
const readyId = 'superadmin_analytics_reports_health-main-ready';
const searchId = 'analytics_reports_health-search-input';

test.describe('superadmin_analytics_reports_health: independent feature route', () => {
  test.skip(
    !process.env.E2E_STORAGE_STATE && process.env.E2E_AUTH_SETUP !== 'true',
    'Provide authenticated host session',
  );

  test('loads the own route cleanly with primary filter controls', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(route);
    await expect(page).toHaveURL(new RegExp('superadmin_analytics/analytics_reports_health'));
    await expect(page.getByTestId(readyId)).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByTestId(searchId)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('keeps layout overflow-free at 375x812 mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(route);
    await expect(page.getByTestId(readyId)).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
