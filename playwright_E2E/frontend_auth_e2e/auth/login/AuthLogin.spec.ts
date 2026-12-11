import { expect, test } from '@playwright/test';

import { StatusCodes } from 'http-status-codes';

import { AuthLoginE2eRouteConstants } from './AuthLoginE2eRouteConstants';



/**
 * RESPONSIBILITY: Proves the public Auth Login route and secure Auth route contracts through user-observable browser behavior.
 * DATA FLOW: Browser route -> Login UI -> Auth actions -> session/refresh/logout endpoints -> observable result.
 */
test.describe('Auth Login', () => {
  test('renders the Login controls and blocks an empty submission', async ({ page }) => {
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    await expect(page.getByTestId('auth_login-form-email')).toBeVisible();
    await expect(page.getByTestId('auth_login-form-password')).toBeVisible();
    await page.getByTestId('auth_login-form-submit').click();
    await expect(page.getByTestId('auth_login-form-email-error')).toBeVisible();
    await expect(page.getByTestId('auth_login-form-password-error')).toBeVisible();
  });

  test('shows one credential login without demo or unsupported actions', async ({ page }) => {
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    await expect(page.getByTestId('auth_login-form-email')).toHaveValue('');
    await expect(page.getByTestId('auth_login-form-password')).toHaveValue('');
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'GymSmart home' })).toHaveCount(1);
    await expect(page.getByRole('button', { name: /launch demo|forgot password/i })).toHaveCount(0);
    await expect(page.getByRole('checkbox', { name: /remember me/i })).toHaveCount(0);
    await expect(page.getByText('Quick demo access')).toHaveCount(0);
  });

  test('blocks short passwords and handles offline sign-in', async ({ page, context }) => {
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    await page.getByTestId('auth_login-form-email').fill('member@example.org');
    await page.getByTestId('auth_login-form-password').fill('123');
    await page.getByTestId('auth_login-form-submit').click();
    await expect(page.getByTestId('auth_login-form-password-error')).toContainText('at least 6');
    await context.setOffline(true);
    await expect(page.getByText('You are offline. Reconnect to sign in.')).toBeVisible();
    await expect(page.getByTestId('auth_login-form-submit')).toBeDisabled();
    await context.setOffline(false);
    await expect(page.getByTestId('auth_login-form-submit')).toBeEnabled();
  });

  test('keeps credential controls and heading compact across viewports', async ({ page }) => {
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    for (const width of [320, 375, 480, 600, 768, 820, 821, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const form = page.getByTestId('auth_login-form-root');
      const bounds = await form.boundingBox();
      expect(bounds!.width).toBeLessThanOrEqual(384);
      if (width <= 820) expect(bounds!.width).toBeGreaterThanOrEqual(Math.min(384, width - 32) - 1);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (width <= 820) await expect(page.getByTestId('auth_login-hero')).toBeHidden();
      else await expect(page.getByTestId('auth_login-hero')).toBeVisible();
      for (const id of ['auth_login-form-email', 'auth_login-form-password', 'auth_login-form-submit']) {
        const control = await page.getByTestId(id).boundingBox();
        expect(control!.height).toBeGreaterThanOrEqual(44);
        expect(control!.height).toBeLessThanOrEqual(48);
        expect(control!.x).toBeGreaterThanOrEqual(0);
        expect(control!.x + control!.width).toBeLessThanOrEqual(width + 1);
      }
      expect(await page.getByRole('heading', { level: 1 }).evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeLessThanOrEqual(28);
    }
  });

  test('keeps sign-in accessible in short landscape view and both themes', async ({ page }) => {
    await page.setViewportSize({ width: 667, height: 375 });
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    for (let theme = 0; theme < 2; theme += 1) {
      await page.getByRole('button', { name: 'Toggle theme' }).click();
      const submit = page.getByTestId('auth_login-form-submit');
      await submit.scrollIntoViewIfNeeded();
      await expect(submit).toBeInViewport();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });

  test('presents focused account sign-in copy without promotional claims', async ({ page }) => {
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    await expect(page).toHaveTitle('Sign in | GymSmart 360 ERP');
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
    await expect(page.getByText('Enter your account email and password.')).toBeVisible();
    await expect(page.getByText('Need help accessing your account? Contact your administrator.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toHaveCount(1);
  });

  test('toggles password visibility without submitting the form', async ({ page }) => {
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    const password = page.getByTestId('auth_login-form-password');
    const toggle = page.getByTestId('auth_login-form-password-toggle');
    await password.fill('demo123');
    await toggle.click();
    await expect(password).toHaveAttribute('type', 'text');
    await expect(page.getByTestId('auth_login-form-password-toggle')).toHaveAttribute('aria-pressed', 'true');
  });

  test('executes the supplied host login journey when credentials are configured', async ({ page }) => {
    test.skip(!process.env.AUTH_E2E_EMAIL || !process.env.AUTH_E2E_PASSWORD, 'Requires host application Auth E2E credentials and working session/backend infrastructure.');
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    await page.getByTestId('auth_login-form-email').fill(process.env.AUTH_E2E_EMAIL!);
    await page.getByTestId('auth_login-form-password').fill(process.env.AUTH_E2E_PASSWORD!);
    await page.getByTestId('auth_login-form-submit').click();
    const dashboardTargets: string[] = [
      AuthLoginE2eRouteConstants.PAGES.SUPERADMIN_DASHBOARD,
      AuthLoginE2eRouteConstants.PAGES.ADMIN_DASHBOARD,
      AuthLoginE2eRouteConstants.PAGES.MANAGER_DASHBOARD,
      AuthLoginE2eRouteConstants.PAGES.TRAINER_DASHBOARD,
    ];
    await expect.poll(() => dashboardTargets.includes(new URL(page.url()).pathname)).toBe(true);
  });

  test('rejects an unauthenticated refresh request instead of creating a session', async ({ page }) => {
    const response = await page.request.post(AuthLoginE2eRouteConstants.API.REFRESH);
    expect(response.status()).toBe(StatusCodes.UNAUTHORIZED);
    const body = await response.json();
    expect(body.data).toBeNull();
  });

  test('accepts idempotent local logout cleanup without requiring browser token access', async ({ page }) => {
    const response = await page.request.post(AuthLoginE2eRouteConstants.API.LOGOUT);
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.data).toBeNull();
    const setCookieHeader = response.headers()['set-cookie'] || '';
    expect(setCookieHeader).toContain('HttpOnly');
  });

  test('keeps the Login surface usable at the mobile breakpoint', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    await expect(page.getByTestId('auth_login-form-root')).toBeVisible();
    await expect(page.getByTestId('auth_login-form-email')).toBeVisible();
    await expect(page.getByTestId('auth_login-form-password')).toBeVisible();
    await expect(page.getByTestId('auth_login-hero')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('keeps the Login surface usable at the documented narrow 320px viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    await expect(page.getByTestId('auth_login-form-root')).toBeVisible();
    await expect(page.getByTestId('auth_login-form-password-toggle')).toBeVisible();
    await expect(page.getByTestId('auth_login-hero')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('keeps the Login tablet layout usable at 768px without showing the desktop hero', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    await expect(page.getByTestId('auth_login-form-root')).toBeVisible();
    await expect(page.getByTestId('auth_login-hero')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('keeps the desktop hero and two-column geometry at the desktop breakpoint', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(AuthLoginE2eRouteConstants.PAGES.LOGIN);
    await expect(page.getByTestId('auth_login-hero')).toBeVisible();
    await expect(page.getByTestId('auth_login-form-root')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

});
