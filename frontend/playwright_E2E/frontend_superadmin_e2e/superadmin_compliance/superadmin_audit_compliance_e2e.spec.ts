import { expect, test } from '@playwright/test';

const route = '/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard';
const readyId = 'superadmin_audit_compliance-superadmin-compliance-main-page-ready';
const controlId = 'superadmin-compliance-registered-tenants';

test.describe('Superadmin Compliance — feature-specific E2E', () => {
  test('renders the owning feature surface without client or Next.js errors', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto(route);
    await expect(page.getByTestId(readyId)).toBeVisible();
    await expect(page.getByTestId(controlId)).toBeVisible();
    await expect(page.locator('nextjs-portal')).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test('verifies zero mobile horizontal overflow across compliance sections', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(route);
    await expect(page.getByTestId(readyId)).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
