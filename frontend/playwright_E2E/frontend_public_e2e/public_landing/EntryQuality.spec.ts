import { expect, test } from '@playwright/test';

const pages = [
  { name: 'erp-home', path: '/', primary: 'home-nav-login' },
  { name: 'login', path: '/frontend_auth/auth_login/login_credentials_and_demo_access', primary: 'auth_login-form-submit' },
  { name: 'public-landing', path: '/frontend_public/public_landing', primary: 'public_landing-hero-start-journey' },
] as const;

for (const surface of pages) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${surface.name} / ${theme}: layout and visible controls`, async ({ page }, testInfo) => {
      await page.addInitScript(value => localStorage.setItem('theme', value), theme);
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(surface.path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect.poll(() => page.locator('html').evaluate(el => el.classList.contains('dark'))).toBe(theme === 'dark');
      for (const [width, height] of [[320, 720], [375, 812], [768, 900], [821, 900], [1024, 768], [1280, 900], [1440, 900], [1920, 1080]]) {
        await page.setViewportSize({ width, height });
        const primary = page.getByTestId(surface.primary);
        await expect(primary).toBeVisible();
        const rect = await primary.boundingBox();
        expect(rect!.height).toBeGreaterThanOrEqual(44);
        expect(rect!.x).toBeGreaterThanOrEqual(0);
        expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 1);
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        if (width === 375 || width === 1440) {
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
          await testInfo.attach(`${surface.name}-${theme}-${width}`, { body: await page.screenshot({ fullPage: true, animations: 'disabled' }), contentType: 'image/png' });
        }
      }
      if (surface.name === 'login') {
        await page.getByTestId(surface.primary).click();
        await expect(page.getByTestId('auth_login-form-email-error')).toBeVisible();
        await expect(page.getByTestId('auth_login-form-password-error')).toBeVisible();
      }
      if (surface.name === 'public-landing') {
        await expect(page.locator('#testimonials, #transformations')).toHaveCount(0);
        await expect(page.locator('#home img')).toHaveCount(1);
      }
      expect(errors).toEqual([]);
    });
  }
}
