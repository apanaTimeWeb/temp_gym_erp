import { expect, test } from '@playwright/test';

const route = '/frontend_superadmin/superadmin_account/account_profile_overview';
const readyId = 'superadmin_account_profile-superadmin-profile-main-page-ready';

test.describe('Superadmin My Profile — feature-specific E2E', () => {
  test('renders the owning feature surface without client errors or horizontal overflow at 320px and 1280px', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(route);
      await expect(page.getByTestId(readyId)).toBeVisible();
      const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflowX).toBe(false);
    }

    await expect(page.locator('nextjs-portal')).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test('navigates from profile overview to the independent security sub-module', async ({ page }) => {
    await page.goto(route);
    await expect(page.getByTestId(readyId)).toBeVisible();
    const securityLink = page.getByRole('link', { name: /security/i });
    await expect(securityLink).toBeVisible();
    await securityLink.click();
    await expect(page).toHaveURL(/\/frontend_superadmin\/superadmin_account\/account_security/);
  });
});
