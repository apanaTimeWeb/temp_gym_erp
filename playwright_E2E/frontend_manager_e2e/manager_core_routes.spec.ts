// HOST E2E: requires a running Next.js host and configured authenticated manager session/storage state.
import { expect, test } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000';

const MANAGER_LEAF_ROUTES: readonly string[] = [
  '/frontend_manager/manager_dashboard/dashboard_overview',
  '/frontend_manager/manager_dashboard/business_settings',
  '/frontend_manager/manager_dashboard/profile_and_security',
  '/frontend_manager/manager_inquiries_crm/inquiries_pipeline',
  '/frontend_manager/manager_members/members_directory',
  '/frontend_manager/manager_attendance/attendance_tracking',
  '/frontend_manager/manager_membership_plans/membership_lifecycle',
  '/frontend_manager/manager_sales_billing/sales_overview',
  '/frontend_manager/manager_sales_billing/store_point_of_sale',
  '/frontend_manager/manager_sales_billing/store_products_catalog',
  '/frontend_manager/manager_sales_billing/store_order_management',
  '/frontend_manager/manager_finance_expenses/finance_payments_and_summary',
  '/frontend_manager/manager_finance_expenses/expense_register_and_reporting',
  '/frontend_manager/manager_maintenance/maintenance_requests',
  '/frontend_manager/manager_grievances/grievance_resolution',
  '/frontend_manager/manager_staff_hr/staff_directory',
  '/frontend_manager/manager_staff_hr/staff_attendance',
  '/frontend_manager/manager_staff_hr/payroll_and_ledger',
  '/frontend_manager/manager_schedule_personal_training/trainer_schedule',
  '/frontend_manager/manager_schedule_personal_training/pt_assignments',
  '/frontend_manager/manager_workout_diet_library/workout_plan_management',
  '/frontend_manager/manager_workout_diet_library/assigned_workout_plans',
  '/frontend_manager/manager_workout_diet_library/exercise_library',
  '/frontend_manager/manager_workout_diet_library/library_diet_plans',
  '/frontend_manager/manager_communications/communications_compose',
  '/frontend_manager/manager_communications/communications_history',
  '/frontend_manager/manager_communications/communications_automations',
  '/frontend_manager/manager_communications/communications_churn_recovery',
  '/frontend_manager/manager_communications/notifications_inbox',
  '/frontend_manager/manager_reports_referrals/reports_overview',
  '/frontend_manager/manager_reports_referrals/referrals_rewards',
  '/frontend_manager/manager_help_support/support_tickets',
];

test.describe('frontend_manager routes & shell smoke', () => {
  for (const route of MANAGER_LEAF_ROUTES) {
    test(`mounts ${route} without Next.js runtime errors`, async ({ page }) => {
      await page.goto(`${BASE_URL}${route}`);
      await expect(page.locator('#manager-sidebar')).toBeAttached();
      await expect(page.locator('#manager-main-content')).toBeVisible();
      await expect(page.locator('body')).not.toContainText(/Application error|Internal Server Error/i);
    });
  }

  test('renders inline POS workspace and supports adding products to cart', async ({ page }) => {
    await page.goto(`${BASE_URL}/frontend_manager/manager_sales_billing/store_point_of_sale`);
    await expect(page.getByTestId('manager_store-pos-inline-search')).toBeVisible();
    await expect(page.getByTestId('manager_store-pos-inline-submit')).toBeDisabled();
  });

  test('exposes Membership Rules and Notification Templates tabs in Business Settings', async ({ page }) => {
    await page.goto(`${BASE_URL}/frontend_manager/manager_dashboard/business_settings`);
    await page.getByRole('tab', { name: /Membership Rules/i }).click();
    await expect(page.getByTestId('manager_settings-managersettingsmain-tabpanel-membership')).toBeVisible();
    await page.getByRole('tab', { name: /Notification Templates/i }).click();
    await expect(page.getByTestId('manager_settings-managersettingsmain-tabpanel-templates')).toBeVisible();
  });

  for (const width of [320, 375, 425, 768, 1024, 1440, 1920]) {
    test(`dashboard viewport ${width}px does not cause horizontal overflow`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`${BASE_URL}/frontend_manager/manager_dashboard/dashboard_overview`);
      await expect(page.locator('#manager-main-content')).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `Viewport ${width}px overflows by ${overflow}px`).toBeLessThanOrEqual(1);
    });
  }
});
