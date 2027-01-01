// RESPONSIBILITY: Unit tests covering date bounds, MB-to-GB conversion, null omission, RAG output, and query service.
// FLOW: Jest --runInBand -> verifies Mon-Sun this_week, impossible dates, span caps, and zero-row behavior.

import {
  isValidCalendarDate,
  megabytesToGb,
  resolveUsageDateBounds,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-domain/superadmin-billing-usage-meters-dashboard.domain';
import { SuperadminUsageMeterInvalidRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-exceptions/superadmin-billing-usage-meters-dashboard.exceptions';
import { mapUsageMetersToRag } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-mappers/superadmin-billing-usage-meters-dashboard-rag.mapper';
import { mapUsageMeterRowToWire } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-mappers/superadmin-billing-usage-meters-dashboard.mapper';
import { SuperadminBillingUsageMetersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-repositories/superadmin-billing-usage-meters-read.repository';
import { createUsageMetersTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-tests/harness/superadmin-billing-usage-meters-dashboard.harness';

import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type { RawUsageMeterAggregateRow } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-types/superadmin-billing-usage-meters-dashboard.types';

const SAMPLE_ROW: RawUsageMeterAggregateRow = {
  gym_id: '550e8400-e29b-41d4-a716-446655441401',
  gym_name: 'Iron Paradise',
  gym_member_count: 150,
  sms_sent: '850',
  sms_limit: '1000',
  whatsapp_sent: '400',
  whatsapp_limit: '500',
  emails_sent: '5000',
  email_limit: '10000',
  api_calls: '15000',
  api_calls_limit: null,
  db_mb: '1536',
  media_mb: '5120',
  active_members: null,
  total_members: null,
  staff_count: '5',
  member_limit: 500,
  staff_limit: 10,
  storage_limit_gb: '10.00',
  billing_cycle_end: '2026-12-31',
};

describe('billing-usage-meters-dashboard domain & mappers', () => {
  it('resolves this_week Mon-Sun, this_month, and rejects impossible/inverted/oversized windows', () => {
    expect(isValidCalendarDate('2026-02-28')).toBe(true);
    expect(isValidCalendarDate('2026-02-30')).toBe(false);

    const wed = new Date('2026-12-23T12:00:00.000Z');
    expect(resolveUsageDateBounds({ range: 'this_week', now: wed })).toEqual({
      fromDate: '2026-12-21',
      toDate: '2026-12-27',
    });
    expect(resolveUsageDateBounds({ range: 'this_month', now: wed })).toEqual({
      fromDate: '2026-12-01',
      toDate: '2026-12-23',
    });
    expect(() =>
      resolveUsageDateBounds({ range: 'custom', from: '2026-12-25', to: '2026-12-20' }),
    ).toThrow(SuperadminUsageMeterInvalidRangeException);
    expect(() =>
      resolveUsageDateBounds({ range: 'custom', from: '2024-01-01', to: '2026-12-31' }),
    ).toThrow(SuperadminUsageMeterInvalidRangeException);
  });

  it('converts MB to GB cleanly, omits null apiCallsLimit, and falls back to gym member_count', () => {
    expect(megabytesToGb(1536)).toBe(1.5);
    expect(megabytesToGb(0)).toBe(0);

    const wire = mapUsageMeterRowToWire(SAMPLE_ROW);
    expect(wire.databaseGb).toBe(1.5);
    expect(wire.mediaGb).toBe(5);
    expect(wire.activeMembers).toBe(150);
    expect(wire.totalMembers).toBe(150);
    expect('apiCallsLimit' in wire).toBe(false);

    const rag = mapUsageMetersToRag([wire]);
    expect(rag).toContain('6.50/10');
    expect(mapUsageMetersToRag([])).toContain('No usage meters matched');
  });

  it('returns canonical empty list metadata and propagates read results cleanly', async () => {
    const h = createUsageMetersTestHarness();
    h.readRepo.listAggregated.mockResolvedValueOnce({ rows: [], total: 0 });
    const empty = await h.queryService.listUsageMeters({ page: 1, limit: 50, range: 'this_month' });
    expect(empty.data).toEqual([]);
    expect(empty.meta.totalPages).toBe(0);
  });

  it('casts billing_cycle_end in explicit UTC to avoid session timezone drift (BUG-0031)', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ total: '1' }])
      .mockResolvedValueOnce([SAMPLE_ROW]);
    const provider = { getDataSource: jest.fn().mockResolvedValue({ query }) } as unknown as MasterDataSourceProvider;
    const repo = new SuperadminBillingUsageMetersReadRepository(provider);
    await repo.listAggregated({ fromDate: '2026-12-01', toDate: '2026-12-31' }, 1, 50);
    const dataSql = String(query.mock.calls[1]?.[0] ?? '');
    expect(dataSql).toContain(`(sub."expires_at" AT TIME ZONE 'UTC')::date`);
    expect(dataSql).toContain(`(NOW() AT TIME ZONE 'UTC')::date`);
    expect(dataSql).not.toContain('CURRENT_DATE');
  });
});
