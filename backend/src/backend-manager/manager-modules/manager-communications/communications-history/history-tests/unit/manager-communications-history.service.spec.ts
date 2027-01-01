// RESPONSIBILITY: Unit tests verifying campaign mapping, honest zero KPIs, DB-failure propagation, unsupported channel handling, cache hit, and RAG output.
// FLOW: Jest -> communications-history harness -> zero live PG/Redis required.

import { toDbChannelFilter } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-domain/manager-communications-history.domain';
import { HistoryQueryFailedException } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-exceptions/manager-communications-history.exceptions';
import {
  mapHistoryCampaignsToRag,
  mapHistoryKpisToRag,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-mappers/manager-communications-history-rag.mapper';
import {
  toHistoryCampaignWire,
  toHistoryKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-mappers/manager-communications-history.mapper';
import { ManagerCommHistoryReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-repositories/manager-communications-history-read.repository';
import { HISTORY_SEED_IDS } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-tests/fixtures/manager-communications-history-mock-scenarios';
import {
  createHistoryTestHarness,
  type HistoryHarnessDeps,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-tests/harness/communications-history.harness';

import type { HistoryCampaignsQueryDto } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-dto/manager-communications-history-query.dto';

function buildDeps(): HistoryHarnessDeps {
  return {
    tenantContext: {
      getGymId: jest.fn(() => HISTORY_SEED_IDS.GYM_ID),
      getBranchId: jest.fn(() => HISTORY_SEED_IDS.BRANCH_ID),
      getRequestId: jest.fn(() => HISTORY_SEED_IDS.REQUEST_ID),
    },
    redisCache: {
      buildKey: jest.fn((ns: string, scope: string, id: string) => `${ns}:${scope}:${id}`),
      get: jest.fn(async () => ({ status: 'MISS' as const, value: null })),
      set: jest.fn(async () => undefined),
    },
    readRepo: {
      findCampaigns: jest.fn(async () => ({ rows: [], total: 0 })),
      aggregateKpis: jest.fn(async () => undefined),
      findTenantTimezone: jest.fn(async () => 'Asia/Kolkata'),
    },
  } as unknown as HistoryHarnessDeps;
}

describe('ManagerCommHistory — Unit & Read-Service Tests', () => {
  it('maps SQL campaign row to frontend wire schema cleanly and omits empty subject/scheduledAt', () => {
    const wire = toHistoryCampaignWire({
      id: HISTORY_SEED_IDS.CAMPAIGN_ID,
      title: 'Renewal Drive',
      channel: 'WHATSAPP',
      segment: 'EXPIRING_7_DAYS',
      segment_label: 'Expiring in 7 Days',
      subject: null,
      message: 'Renew soon!',
      status: 'SCHEDULED',
      recipient_count: '12',
      sent_count: 0,
      delivered_count: 0,
      failed_count: 0,
      sent_by_name: 'Manager',
      sent_at: new Date('2026-12-26T08:00:00.000Z'),
      scheduled_at: null,
    });
    expect(wire.channel).toBe('whatsapp');
    expect(wire.segment).toBe('expiring_7_days');
    expect(wire.status).toBe('scheduled');
    expect(wire.recipientCount).toBe(12);
    expect('subject' in wire).toBe(false);
    expect('scheduledAt' in wire).toBe(false);
  });

  it('returns honest zero KPIs for empty DB row and maps unsupported channels to null', () => {
    expect(toHistoryKpiWire(undefined)).toEqual({
      totalSent: 0,
      whatsappSent: 0,
      emailSent: 0,
      campaignsThisMonth: 0,
    });
    expect(toDbChannelFilter('sms')).toBeNull();
    expect(toDbChannelFilter('push')).toBeNull();
    expect(toDbChannelFilter('whatsapp')).toBe('WHATSAPP');
    expect(toDbChannelFilter('email')).toBe('EMAIL');
  });

  it('propagates DB errors as safe 500 instead of silently returning empty lists or zero KPIs', async () => {
    const deps = buildDeps();
    deps.readRepo.findCampaigns.mockRejectedValueOnce(new Error('PG connection reset'));
    deps.readRepo.aggregateKpis.mockRejectedValueOnce(new Error('PG timeout'));
    const { queryService } = createHistoryTestHarness(deps);

    await expect(
      queryService.findCampaigns({ page: 1, limit: 10 } as HistoryCampaignsQueryDto),
    ).rejects.toBeInstanceOf(HistoryQueryFailedException);
    await expect(queryService.getKpis()).rejects.toBeInstanceOf(HistoryQueryFailedException);
  });

  it('formats RAG markdown cleanly without exposing raw message bodies', () => {
    const ragList = mapHistoryCampaignsToRag({
      campaigns: [
        {
          id: HISTORY_SEED_IDS.CAMPAIGN_ID,
          title: 'Monthly Notice',
          channel: 'email',
          segment: 'all_active',
          segmentLabel: 'All Active Members',
          message: 'Sensitive body text omitted from RAG.',
          recipientCount: 50,
          sentCount: 0,
          status: 'scheduled',
          sentAt: '2026-12-26T08:00:00.000Z',
          sentBy: 'Manager',
          failedCount: 0,
          deliveredCount: 0,
        },
      ],
      total: 1,
    });
    expect(ragList).toContain('Monthly Notice');
    expect(ragList).not.toContain('Sensitive body text');
    expect(mapHistoryKpisToRag({ totalSent: 0, whatsappSent: 0, emailSent: 0, campaignsThisMonth: 1 })).toContain(
      'Campaigns This Month: 1',
    );
  });

  it('returns cached KPI response without hitting DB on Redis HIT', async () => {
    const deps = buildDeps();
    deps.redisCache.get.mockResolvedValueOnce({
      status: 'HIT',
      value: { totalSent: 10, whatsappSent: 6, emailSent: 4, campaignsThisMonth: 2 },
    });
    const { queryService } = createHistoryTestHarness(deps);
    const result = await queryService.getKpis();
    expect(result.totalSent).toBe(10);
    expect(deps.readRepo.aggregateKpis).not.toHaveBeenCalled();
  });

  it('escapes ILIKE wildcards with ESCAPE clause and enforces statement_timeout/release on history reads', async () => {
    const query = jest.fn(async (sql: string, _params?: unknown[]) => (sql.includes('COUNT(*)') ? [{ total: 0 }] : []));
    const runner = { connect: jest.fn(async () => undefined), query, release: jest.fn(async () => undefined) };
    const repo = new ManagerCommHistoryReadRepository({
      getCurrentTenantDataSource: jest.fn(async () => ({ createQueryRunner: () => runner })),
    } as never);

    const res = await repo.findCampaigns({
      gymId: HISTORY_SEED_IDS.GYM_ID,
      branchId: HISTORY_SEED_IDS.BRANCH_ID,
      search: '50%_off\\vip',
      page: 1,
      limit: 10,
    });
    expect(res).toEqual({ rows: [], total: 0 });
    expect(query.mock.calls[0]?.[0]).toContain('SET statement_timeout =');
    const countCall = query.mock.calls[1];
    expect(countCall?.[0]).toContain(`ESCAPE '\\'`);
    expect(countCall?.[1]?.[2]).toBe('%50\\%\\_off\\\\vip%');
    expect(query.mock.calls[2]?.[0]).toBe('RESET statement_timeout');
    expect(runner.release).toHaveBeenCalledTimes(1);
  });
});
