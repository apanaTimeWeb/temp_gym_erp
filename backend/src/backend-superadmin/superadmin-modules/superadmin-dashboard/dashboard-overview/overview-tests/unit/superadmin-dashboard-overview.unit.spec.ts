// RESPONSIBILITY: Unit tests for status mapping, health scoring, UTC window resolution, RAG redaction, and query service orchestration.
// FLOW: Jest --runInBand -> domain + window utils + mapper + harness.

import { resolveDashboardUtcWindow } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-domain/superadmin-dashboard-overview-window.utils';
import {
  calcPercentDelta,
  computePlatformHealthScore,
  resolveDashboardTenantStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-domain/superadmin-dashboard-overview.domain';
import { SuperadminDashboardInvalidDateRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-exceptions/superadmin-dashboard-overview.exceptions';
import { mapDashboardOverviewToRag } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview-rag.mapper';
import { createDashboardOverviewTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-tests/harness/superadmin-dashboard-overview.harness';

describe('dashboard-overview unit verification', () => {
  it('maps MASTER_DB gym status axes accurately and computes delta & honest health score', () => {
    expect(resolveDashboardTenantStatus('INACTIVE', 'ACTIVE', 'ACTIVE')).toBe('SUSPENDED');
    expect(resolveDashboardTenantStatus('ACTIVE', 'ACTIVE', 'SUSPENDED')).toBe('SUSPENDED');
    expect(resolveDashboardTenantStatus('ACTIVE', 'TRIAL', 'ACTIVE')).toBe('TRIAL');
    expect(resolveDashboardTenantStatus('ACTIVE', 'ACTIVE', 'ACTIVE')).toBe('ACTIVE');
    expect(resolveDashboardTenantStatus('ACTIVE', 'EXPIRED', 'ACTIVE')).toBe('CANCELLED');

    expect(calcPercentDelta(120, 100)).toBe(20);
    expect(calcPercentDelta(50, 0)).toBe(100);
    expect(calcPercentDelta(0, 0)).toBe(0);

    expect(
      computePlatformHealthScore({
        totalGyms: 0,
        activeGyms: 0,
        suspendedGyms: 0,
        cancelledGyms: 0,
        overdueInvoicesCount: 0,
      }),
    ).toBeUndefined();

    expect(
      computePlatformHealthScore({
        totalGyms: 10,
        activeGyms: 10,
        suspendedGyms: 0,
        cancelledGyms: 0,
        overdueInvoicesCount: 0,
      }),
    ).toBe(100);
  });

  it('resolves UTC comparison windows and rejects invalid or reversed custom dates', () => {
    const now = new Date('2026-06-15T12:00:00.000Z');
    const win = resolveDashboardUtcWindow('custom', '2026-01-01', '2026-01-31', now);
    expect(win.rangeStart.toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(win.rangeEnd.toISOString()).toBe('2026-02-01T00:00:00.000Z');

    expect(() => resolveDashboardUtcWindow('custom', '2026-02-30', '2026-03-01', now)).toThrow(
      SuperadminDashboardInvalidDateRangeException,
    );
    expect(() => resolveDashboardUtcWindow('custom', '2026-04-10', '2026-04-01', now)).toThrow(
      SuperadminDashboardInvalidDateRangeException,
    );
  });

  it('orchestrates empty-platform response honestly (no fake score, empty series) and produces PII-free RAG markdown', async () => {
    const h = createDashboardOverviewTestHarness();
    h.readRepo.getCountsAndMeta.mockResolvedValueOnce({
      currency: 'INR',
      earliest_start: null,
      total_gyms: 0,
      active_gyms: 0,
      suspended_gyms: 0,
      trial_gyms: 0,
      cancelled_gyms: 0,
      total_end_users: '0',
      trials_expiring_7d: 0,
      overdue_invoices_count: 0,
      pending_revenue_minor: '0',
    });
    h.readRepo.getWindowRevenue
      .mockResolvedValueOnce({ mrr_minor: '0', active_paying_tenants: 0 })
      .mockResolvedValueOnce({ mrr_minor: '0', active_paying_tenants: 0 });
    h.readRepo.getRecentOnboards.mockResolvedValueOnce([]);
    h.seriesRepo.getTierRevenue.mockResolvedValueOnce([]);
    h.seriesRepo.getGeoRevenue.mockResolvedValueOnce([]);
    h.seriesRepo.getRevenueSeries.mockResolvedValueOnce([]);
    h.seriesRepo.getGrowthSeries.mockResolvedValueOnce([]);

    const data = await h.queryService.getDashboard({ range: 'this_month', format: 'json' });
    expect(data.metrics.platformHealthScore).toBeUndefined();
    expect(data.metrics.arpu).toBe(0);
    expect(data.revenue).toEqual([]);
    expect(data.growth).toEqual([]);

    const md = mapDashboardOverviewToRag({
      ...data,
      metrics: {
        ...data.metrics,
        recentOnboards: [
          {
            id: '11111111-1111-4111-8111-111111111801',
            name: 'Secret Gym',
            ownerName: 'Hidden Owner',
            adminEmail: 'owner@secret.test',
            phone: '9999999999',
            status: 'ACTIVE',
            plan: 'Pro',
            createdAt: '2026-06-01T00:00:00.000Z',
            memberCount: 10,
            monthlyRevenue: 50000,
            currency: 'INR',
            databaseVersion: 'v1.0.0',
          },
        ],
      },
    });
    expect(md).toContain('| Platform Health Score | N/A |');
    expect(md).not.toContain('owner@secret.test');
    expect(md).not.toContain('9999999999');
    expect(md).not.toContain('Hidden Owner');
  });
});
