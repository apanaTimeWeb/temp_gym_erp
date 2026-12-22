import { expect, test } from '@playwright/test';

const login = '/frontend_auth/auth_login/login_credentials_and_demo_access';
const publicLanding = '/frontend_public/public_landing';
const rgb = (hex: string) => 'rgb(' + hex.match(/../g)!.map(v => parseInt(v, 16)).join(', ') + ')';

test.describe('Entry pages theme consistency', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`${theme} mode uses readable text and persists across all entry pages`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.addInitScript(value => localStorage.setItem('theme', value), theme);
      const dark = theme === 'dark';
      const fg = rgb(dark ? 'F8FAFC' : '111111');
      const accent = rgb(dark ? 'FF9A70' : 'A83A12');
      await page.goto('/');
      await expect(page.locator('.sg-home')).toHaveCSS('background-color', rgb(dark ? '070B14' : 'F4F6FA'));
      await expect(page.locator('#home-title')).toHaveCSS('color', fg);
      await expect(page.locator('#home-title span')).toHaveCSS('color', accent);
      await expect(page.getByTestId('home-nav-login')).toHaveCSS('color', rgb('111827'));
      await page.getByTestId('home-nav-login').click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('color', fg);
      await expect(page.getByTestId('auth_login-form-submit')).toHaveCSS('color', rgb('111827'));
      const input = page.getByTestId('auth_login-form-email');
      await expect(input).toHaveCSS('color', fg);
      await expect(input.locator('..')).toHaveCSS('background-color', rgb(dark ? '0D1422' : 'FFFFFF'));
      await expect(input.locator('..')).toHaveCSS('border-top-color', rgb(dark ? '64748B' : '71717A'));
      await page.getByTestId('auth_login-form-submit').click();
      await expect(page.getByTestId('auth_login-form-email-error')).toHaveCSS('color', rgb(dark ? 'FB7185' : '991B1B'));
      await page.goto(publicLanding);
      await expect(page.locator('#home h1 span')).toHaveCSS('color', accent);
      await expect(page.getByTestId('public_landing-hero-start-journey')).toHaveCSS('color', rgb('111827'));
    });
  }

  test('theme toggle persists after navigation and reload', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Toggle theme' });
    const wasDark = await page.locator('html').evaluate(el => el.classList.contains('dark'));
    await toggle.click();
    const selected = wasDark ? 'light' : 'dark';
    await expect.poll(() => page.evaluate(() => localStorage.getItem('theme'))).toBe(selected);
    await page.goto(login);
    await page.reload();
    await expect(page.getByRole('button', { name: 'Toggle theme' })).toHaveAttribute('aria-pressed', String(!wasDark));
  });
});
