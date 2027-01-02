import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_admin/admin_finance/finance_expenses/config/admin_finance_expenses.url_config';
import {
  ADMIN_FINANCE_EXPENSES_API,
  ADMIN_FINANCE_EXPENSES_ROUTES,
} from '@/app/frontend_admin/admin_finance/finance_expenses/config/admin_finance_expenses.url_config';

describe('finance_expenses route and API contract', () => {
  it('declares its canonical internal routes and exports only ROUTES and API', () => {
    expect(ADMIN_FINANCE_EXPENSES_ROUTES.root).toBe('/frontend_admin/admin_finance/finance_expenses');
    expect(ADMIN_FINANCE_EXPENSES_ROUTES.dashboard).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
    expect(ADMIN_FINANCE_EXPENSES_ROUTES.gymBranchDirectory).toBe('/frontend_admin/admin_gyms/gyms_branches_directory');
    expect(Object.keys(urlConfig).sort()).toEqual(['ADMIN_FINANCE_EXPENSES_API', 'ADMIN_FINANCE_EXPENSES_ROUTES']);
  });

  it('declares only finance_expenses-owned API endpoints without sibling payments routes', () => {
    expect(ADMIN_FINANCE_EXPENSES_API.expenses).toBe('/api/v1/admin/finance/expenses/fetchExpenses');
    expect(ADMIN_FINANCE_EXPENSES_API.summary).toBe('/api/v1/admin/finance/summary');
    expect(ADMIN_FINANCE_EXPENSES_API.approve('e/1?x#y')).toBe('/api/v1/admin/finance/expenses/e%2F1%3Fx%23y/approve');
    expect(ADMIN_FINANCE_EXPENSES_API.reject('e-1')).toBe('/api/v1/admin/finance/expenses/e-1/reject');
    expect(() => ADMIN_FINANCE_EXPENSES_API.approve('..')).toThrow('Invalid path identifier');
    expect(() => ADMIN_FINANCE_EXPENSES_API.reject('.')).toThrow('Invalid path identifier');
  });
});
