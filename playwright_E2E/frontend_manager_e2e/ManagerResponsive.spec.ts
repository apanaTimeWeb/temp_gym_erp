import { expect, test } from '@playwright/test';

// Route inventory from the Manager app tree. A real Manager session is required;
// never replace permission checks or manufacture credentials.
const routes = [
  "/frontend_manager/manager_attendance/attendance_tracking",
  "/frontend_manager/manager_communications/communications_automations",
  "/frontend_manager/manager_communications/communications_churn_recovery",
  "/frontend_manager/manager_communications/communications_compose",
  "/frontend_manager/manager_communications/communications_history",
  "/frontend_manager/manager_communications/notifications_inbox",
  "/frontend_manager/manager_dashboard/business_settings",
  "/frontend_manager/manager_dashboard/dashboard_overview",
  "/frontend_manager/manager_dashboard/profile_and_security",
  "/frontend_manager/manager_finance_expenses/expense_register_and_reporting",
  "/frontend_manager/manager_finance_expenses/finance_payments_and_summary",
  "/frontend_manager/manager_grievances/grievance_resolution",
  "/frontend_manager/manager_help_support/support_tickets",
  "/frontend_manager/manager_inquiries_crm/inquiries_pipeline",
  "/frontend_manager/manager_maintenance/maintenance_requests",
  "/frontend_manager/manager_members/members_directory",
  "/frontend_manager/manager_membership_plans/membership_lifecycle",
  "/frontend_manager/manager_reports_referrals/referrals_rewards",
  "/frontend_manager/manager_reports_referrals/reports_overview",
  "/frontend_manager/manager_sales_billing/sales_overview",
  "/frontend_manager/manager_sales_billing/store_order_management",
  "/frontend_manager/manager_sales_billing/store_point_of_sale",
  "/frontend_manager/manager_sales_billing/store_products_catalog",
  "/frontend_manager/manager_schedule_personal_training/pt_assignments",
  "/frontend_manager/manager_schedule_personal_training/trainer_schedule",
  "/frontend_manager/manager_staff_hr/payroll_and_ledger",
  "/frontend_manager/manager_staff_hr/staff_attendance",
  "/frontend_manager/manager_staff_hr/staff_directory",
  "/frontend_manager/manager_workout_diet_library/assigned_workout_plans",
  "/frontend_manager/manager_workout_diet_library/exercise_library",
  "/frontend_manager/manager_workout_diet_library/library_diet_plans",
  "/frontend_manager/manager_workout_diet_library/workout_plan_management"
] as const;
const viewports = [[320,720],[375,812],[768,900],[1024,768],[1440,900]] as const;

test.beforeEach(() => {
  test.skip(!process.env.MANAGER_PLAYWRIGHT_AUTH_STATE, 'Provide an authorized Manager Playwright storage state.');
});

for (const route of routes) {
  test(`responsive manager route: ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator('#manager-main-content')).toBeVisible();
    for (const [width,height] of viewports) {
      await page.setViewportSize({ width,height });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      const geometry = await page.locator('#manager-main-content').boundingBox();
      expect(geometry!.x).toBeGreaterThanOrEqual(0);
      expect(geometry!.x + geometry!.width).toBeLessThanOrEqual(width + 1);
    }
  });
}

test('mobile sidebar and command palette restore keyboard access', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(routes.find(route => route.endsWith('/dashboard_overview'))!);
  const trigger = page.getByTestId('manager_navigation-header-button-sidebar-toggle');
  await trigger.focus();
  await trigger.click();
  await expect(page.locator('#manager-sidebar')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#manager-sidebar')).toHaveAttribute('aria-hidden', 'true');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Control+k');
  const dialog = page.getByTestId('manager_navigation-command-palette-dialog');
  await expect(dialog).toBeVisible();
  const rect = await dialog.boundingBox();
  expect(rect!.x).toBeGreaterThanOrEqual(0);
  expect(rect!.x + rect!.width).toBeLessThanOrEqual(321);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('dashboard KPI cards fit the available content area', async ({ page }) => {
  await page.goto(routes.find(route => route.endsWith('/dashboard_overview'))!);
  const cards = page.locator('.manager-stat-card');
  await expect(cards.first()).toBeVisible();
  for (const [width,height] of viewports) {
    await page.setViewportSize({ width,height });
    for (const card of await cards.all()) {
      const box = await card.boundingBox();
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
      const value = card.locator('.manager-stat-value');
      expect(await value.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    }
  }
});
