import { expect, test } from '@playwright/test';

const route = '/frontend_superadmin/superadmin_affiliates/affiliates_payout_history';
const viewportSizes = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'desktop-1280', width: 1280, height: 800 },
] as const;

test.describe('superadmin_affiliates_payout_history: independent feature route', () => {
  test.skip(
    !process.env.E2E_STORAGE_STATE && process.env.E2E_AUTH_SETUP !== 'true',
    'Provide authenticated host session',
  );

  test('loads the payout history route without client-side exceptions', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(route);
    await expect(page).toHaveURL(new RegExp('superadmin_affiliates/affiliates_payout_history'));
    await expect(page.getByTestId('affiliates_payout_history-main-ready')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('shows semantic search filter and zero horizontal overflow at 320px and 1280px', async ({ page }) => {
    for (const viewport of viewportSizes) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByTestId('affiliates_payout_history-search-input')).toBeVisible();
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Unexpected horizontal overflow at ${viewport.name}`).toBe(false);
    }
  });
});
