// Public login only. Never bypass auth or inject demo identities.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const locale = process.env.NEXT_PUBLIC_APP_LOCALE || 'en';
assert(['en', 'hi'].includes(locale));
const browser = await chromium.launch({ headless: true });
try {
  for (const width of [320, 768, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    try {
      const response = await page.goto('http://127.0.0.1:3000/frontend_auth/auth_login/login_credentials_and_demo_access');
      assert(response?.ok(), 'Login route failed at ' + width);
      const submit = page.getByTestId('auth_login-form-submit');
      await submit.waitFor({ state: 'visible' });
      assert.equal(await page.locator('html').getAttribute('lang'), locale);
      assert.equal((await submit.innerText()).trim(), locale === 'hi' ? 'साइन इन करें' : 'Sign in');
      const metrics = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
      const bounds = await submit.boundingBox();
      assert(metrics.content <= metrics.viewport + 1, 'Horizontal page overflow at ' + width + ': ' + JSON.stringify(metrics));
      assert(bounds && bounds.width >= 44 && bounds.height >= 44 && bounds.x >= -1 && bounds.x + bounds.width <= width + 1, 'Submit target outside viewport or below minimum at ' + width);
      console.log('Public login viewport ' + width + ' passed: ' + JSON.stringify(metrics));
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
