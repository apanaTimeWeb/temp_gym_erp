// RESPONSIBILITY: Unit tests for UTC date bounds, scoring math, enum mapping, LIKE escaping, and PII-free RAG (Gate 8).
// FLOW: Jest -> window resolver + Domain/Mapper + ReadRepository + QueryService -> strict assertions.

import {
  computeHealthScore,
  deriveHealthGrade,
  derivePaymentHealth,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-domain/superadmin-analytics-reports-health.domain';
import { SuperadminHealthInvalidDateRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-exceptions/superadmin-analytics-reports-health.exceptions';
import { mapHealthReportToRag } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-mappers/superadmin-analytics-reports-health-rag.mapper';
import { SuperadminAnalyticsReportsHealthMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-mappers/superadmin-analytics-reports-health.mapper';
import { SuperadminAnalyticsReportsHealthReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-repositories/superadmin-analytics-reports-health-read.repository';
import { SuperadminAnalyticsReportsHealthQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-services/superadmin-analytics-reports-health-query.service';
import { resolveHealthDateBounds } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-services/superadmin-analytics-reports-health-window.utils';

import type { RawTenantHealthRow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-types/superadmin-analytics-reports-health.types';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

const GOOD_ROW: RawTenantHealthRow = {
  id: '77777777-7777-4777-8777-777777777701',
  gym_name: 'Iron Paradise',
  plan_name: 'Pro Monthly',
  plan_label: 'PRO',
  access_status: 'ACTIVE',
  subscription_state: 'ACTIVE',
  sub_status: 'ACTIVE',
  member_count: 100,
  last_login_date: '2026-12-20',
  overdue_invoices: 0,
  open_tickets: 0,
  used_metrics: 4,
  total_metrics: 4,
};

const DORMANT_OVERDUE_ROW: RawTenantHealthRow = {
  id: '77777777-7777-4777-8777-777777777702',
  gym_name: 'Quiet Gym',
  plan_name: null,
  plan_label: 'BASIC',
  access_status: 'INACTIVE',
  subscription_state: 'EXPIRED',
  sub_status: null,
  member_count: 0,
  last_login_date: null,
  overdue_invoices: 2,
  open_tickets: 12,
  used_metrics: 0,
  total_metrics: 0,
};

describe('analytics-reports-health unit suite', () => {
  const fixedNow = new Date('2026-12-23T10:00:00.000Z');

  it('rejects missing, impossible, and inverted custom bounds and resolves inclusive UTC dates', () => {
    expect(() => resolveHealthDateBounds('CUSTOM', undefined, '2026-12-10', fixedNow)).toThrow(
      SuperadminHealthInvalidDateRangeException,
    );
    expect(() => resolveHealthDateBounds('CUSTOM', '2026-02-31', '2026-03-01', fixedNow)).toThrow(
      SuperadminHealthInvalidDateRangeException,
    );
    expect(() => resolveHealthDateBounds('CUSTOM', '2026-08-01', '2026-07-01', fixedNow)).toThrow(
      SuperadminHealthInvalidDateRangeException,
    );

    expect(resolveHealthDateBounds('LAST_MONTH', undefined, undefined, fixedNow)).toEqual({
      startDate: '2026-11-01',
      endDate: '2026-11-30',
    });
  });

  it('computes deterministic payment health, weighted scores, grades, and honest empty values', () => {
    expect(derivePaymentHealth('ACTIVE', 'ACTIVE', 'ACTIVE', 0)).toBe('GOOD');
    expect(derivePaymentHealth('INACTIVE', 'ACTIVE', 'ACTIVE', 0)).toBe('AT_RISK');
    expect(derivePaymentHealth('ACTIVE', 'TRIAL', 'TRIAL', 0)).toBe('AT_RISK');
    expect(derivePaymentHealth('ACTIVE', 'ACTIVE', 'ACTIVE', 1)).toBe('OVERDUE');
    expect(derivePaymentHealth('ACTIVE', 'ACTIVE', 'PAST_DUE', 0)).toBe('OVERDUE');

    expect(computeHealthScore('GOOD', 100, 0, 100)).toBe(100);
    expect(computeHealthScore('OVERDUE', 0, 12, 0)).toBe(0);
    expect(deriveHealthGrade(95)).toBe('A');
    expect(deriveHealthGrade(82)).toBe('B');
    expect(deriveHealthGrade(68)).toBe('C');
    expect(deriveHealthGrade(52)).toBe('D');
    expect(deriveHealthGrade(40)).toBe('F');

    const dormant = SuperadminAnalyticsReportsHealthMapper.toWire(
      SuperadminAnalyticsReportsHealthMapper.toDomain(DORMANT_OVERDUE_ROW),
    );
    expect(dormant.lastLogin).toBe('');
    expect(dormant.featureUsage).toBe(0);
    expect(dormant.paymentHealth).toBe('OVERDUE');
    expect(dormant.score).toBe(0);
    expect(dormant.grade).toBe('F');

    const rag = mapHealthReportToRag([dormant]);
    expect(rag).toContain('lastLogin=never');
    expect(mapHealthReportToRag([])).toContain('No gyms match');
  });

  it('escapes LIKE wildcards and sorts healthiest below riskiest (ascending score)', async () => {
    const queryMock = jest.fn().mockResolvedValueOnce([GOOD_ROW, DORMANT_OVERDUE_ROW]);
    const masterDb = {
      getDataSource: jest.fn().mockResolvedValue({ query: queryMock }),
    } as unknown as MasterDataSourceProvider;
    const repo = new SuperadminAnalyticsReportsHealthReadRepository(masterDb);
    const service = new SuperadminAnalyticsReportsHealthQueryService(repo);

    const rows = await service.listHealthReports({
      preset: 'CUSTOM',
      startDate: '2026-12-01',
      endDate: '2026-12-23',
      search: '50%_gym\\',
      plan: 'PRO_%',
    });

    expect(rows.map((r) => r.id)).toEqual([DORMANT_OVERDUE_ROW.id, GOOD_ROW.id]);
    const params = queryMock.mock.calls[0]?.[1] as unknown[];
    expect(params[2]).toBe('%50\\%\\_gym\\\\%');
    expect(params[3]).toBe('%PRO\\_\\%' + '%');
  });
});
