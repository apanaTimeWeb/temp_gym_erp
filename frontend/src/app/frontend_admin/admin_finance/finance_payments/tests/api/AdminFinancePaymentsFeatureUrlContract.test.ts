import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';
import {
  ADMIN_FINANCE_PAYMENTS_API,
  ADMIN_FINANCE_PAYMENTS_ROUTES,
} from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';

describe('finance_payments route and API contract', () => {
  it('declares its canonical internal routes and exports strictly ROUTES and API', () => {
    expect(ADMIN_FINANCE_PAYMENTS_ROUTES.root).toBe('/frontend_admin/admin_finance/finance_payments');
    expect(ADMIN_FINANCE_PAYMENTS_ROUTES.dashboard).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
    expect(ADMIN_FINANCE_PAYMENTS_ROUTES.memberDirectory).toBe('/frontend_admin/admin_members/members_directory');
    expect(Object.keys(urlConfig).sort()).toEqual(['ADMIN_FINANCE_PAYMENTS_API', 'ADMIN_FINANCE_PAYMENTS_ROUTES']);
  });

  it('encodes member ID as a single API path segment', () => {
    expect(ADMIN_FINANCE_PAYMENTS_API.paymentsByMember('m/1?x#y')).toBe('/api/v1/admin/finance/payments/member/m%2F1%3Fx%23y');
    expect(ADMIN_FINANCE_PAYMENTS_API.paymentsByMember('50%')).toBe('/api/v1/admin/finance/payments/member/50%25');
    expect(ADMIN_FINANCE_PAYMENTS_API.paymentsByMember('member-1')).toBe('/api/v1/admin/finance/payments/member/member-1');
  });

  it('rejects reserved dot-only ID path segments before browser normalization', () => {
    expect(() => ADMIN_FINANCE_PAYMENTS_API.paymentsByMember('.')).toThrow('Invalid path identifier');
    expect(() => ADMIN_FINANCE_PAYMENTS_API.paymentsByMember('..')).toThrow('Invalid path identifier');
    expect(() => ADMIN_FINANCE_PAYMENTS_API.refund('..')).toThrow('Invalid path identifier');
  });

  it('declares encoded options and refund endpoints owned by finance_payments', () => {
    expect(ADMIN_FINANCE_PAYMENTS_API.options).toBe('/api/v1/admin/finance/payments/options');
    expect(ADMIN_FINANCE_PAYMENTS_API.refund('p/1?x#y')).toBe('/api/v1/admin/finance/payments/p%2F1%3Fx%23y/refund');
  });
});
