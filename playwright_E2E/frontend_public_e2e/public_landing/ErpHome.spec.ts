import { expect, test } from '@playwright/test';

test.describe('GymSmart ERP homepage', () => {
  test('shows a single sign-in action and a distinct gym website link', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page).toHaveTitle('GymSmart 360 ERP | Gym Management Platform');
    await expect(page.getByRole('heading', { name: 'Gym management features' })).toBeVisible();
    const workspaces = page.locator('#workspaces');
    await expect(workspaces.getByRole('heading', { name: 'Role-based workspaces' })).toBeVisible();
    await expect(workspaces.locator('article')).toHaveCount(4);
    await expect(workspaces.getByRole('link')).toHaveCount(0);
    await expect(workspaces.getByRole('button')).toHaveCount(0);
    await expect(page.locator('#platform article')).toHaveCount(6);
    await expect(page.locator('main img')).toHaveCount(0);
    await expect(workspaces.locator('.sg-role-icon')).toHaveCount(4);
    await expect(page.locator('#platform .sg-icon')).toHaveCount(6);
    await expect(page.getByText('Gym branches, staff records, payroll and access permissions.')).toBeVisible();
    await expect(page.getByText('Workout plans, diet assignments, coaching sessions and member progress.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toHaveCount(1);
    await expect(page.getByTestId('home-nav-login')).toHaveAttribute('href', '/frontend_auth/auth_login/login_credentials_and_demo_access');
    await expect(page.getByTestId('home-nav-public-landing')).toHaveAttribute('href', '/frontend_public/public_landing');
    await expect(page.getByText(/1-click demo|system online & secure|99\.9%|500\+|2L\+/i)).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Explore the platform' })).toHaveCount(1);
    await page.getByRole('link', { name: 'Explore the platform' }).click();
    await expect(page).toHaveURL(/#platform$/);
  });

  test('keeps desktop headings and primary action compact', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const heading = page.getByRole('heading', { level: 1 });
    const action = page.getByTestId('home-nav-login');
    expect(await heading.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeLessThanOrEqual(48);
    const bounds = await action.boundingBox();
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
    expect(bounds!.height).toBeLessThanOrEqual(48);
  });

  test('fits narrow and desktop screens and keeps login reachable', async ({ page }) => {
    await page.goto('/');
    for (const width of [320, 360, 375, 480, 600, 601, 768, 900, 901, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.getByTestId('home-nav-login')).toBeVisible();
      await expect(page.locator('#workspaces')).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const columns = await page.locator('.sg-feature-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
      expect(columns).toBe(width <= 600 ? 1 : width <= 900 ? 2 : 3);
      const roleColumns = await page.locator('.sg-role-list').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
      expect(roleColumns).toBe(width <= 480 ? 1 : 2);
      const links = page.locator('header a:visible, main a:visible');
      for (const link of await links.all()) {
        const box = await link.boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
      }
    }
  });
  test('keeps the footer at or below the viewport bottom and survives both themes', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1200 });
    await page.goto('/');
    const footer = await page.locator('footer').boundingBox();
    expect(footer!.y + footer!.height).toBeGreaterThanOrEqual(1199);
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.getByRole('button', { name: 'Toggle theme' }).click();
      await expect(page.getByTestId('home-nav-login')).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
});
