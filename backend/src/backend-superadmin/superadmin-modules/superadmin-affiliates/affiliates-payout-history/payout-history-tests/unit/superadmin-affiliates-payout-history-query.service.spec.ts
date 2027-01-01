// RESPONSIBILITY: Unit tests for payout history mapping, BIGINT precision, SQL escaping, status filters, and RAG output (Gate 8).
// FLOW: Jest -> Mapper + ReadRepository + QueryService -> strict assertions.

import { SUPERADMIN_PAYOUT_HISTORY_MESSAGES } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-constants/superadmin-affiliates-payout-history.constants';
import { mapPayoutHistoryListToRag } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-mappers/superadmin-affiliates-payout-history-rag.mapper';
import { SuperadminAffiliatesPayoutHistoryMapper } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-mappers/superadmin-affiliates-payout-history.mapper';
import { SuperadminAffiliatesPayoutHistoryReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-repositories/superadmin-affiliates-payout-history-read.repository';
import { SuperadminAffiliatesPayoutHistoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-services/superadmin-affiliates-payout-history-query.service';

import type { RawAffiliatePayoutRow } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-types/superadmin-affiliates-payout-history.types';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

const PAID_BIGINT_ROW: RawAffiliatePayoutRow = {
  id: '55555555-5555-4555-8555-555555555501',
  affiliate_id: '22222222-2222-4222-8222-222222222201',
  affiliate_name: 'Fitness Growth Media',
  amount_minor: '3500000000',
  currency: 'INR',
  method: 'PAYPAL',
  reference_code: 'PAY-20261223-BIGINT',
  status: 'PAID',
  paid_at: new Date('2026-12-23T10:00:00.000Z'),
  created_at: new Date('2026-12-22T10:00:00.000Z'),
};

const PENDING_NULLABLE_ROW: RawAffiliatePayoutRow = {
  id: '55555555-5555-4555-8555-555555555502',
  affiliate_id: '22222222-2222-4222-8222-222222222202',
  affiliate_name: null,
  amount_minor: '120000',
  currency: 'INR',
  method: 'BANK_TRANSFER',
  reference_code: null,
  status: 'PROCESSING',
  paid_at: null,
  created_at: new Date('2026-12-20T09:00:00.000Z'),
};

describe('affiliates-payout-history unit suite', () => {
  it('maps DB enums, BIGINT values above int4 max, nullable paid_at/ref, and soft-deleted affiliate names cleanly', () => {
    const paidWire = SuperadminAffiliatesPayoutHistoryMapper.toWire(
      SuperadminAffiliatesPayoutHistoryMapper.toDomain(PAID_BIGINT_ROW),
    );
    expect(paidWire.status).toBe('COMPLETED');
    expect(paidWire.method).toBe('PAYPAL');
    expect(paidWire.amount).toBe(3500000000);
    expect(paidWire.referenceId).toBe('PAY-20261223-BIGINT');

    const pendingWire = SuperadminAffiliatesPayoutHistoryMapper.toWire(
      SuperadminAffiliatesPayoutHistoryMapper.toDomain(PENDING_NULLABLE_ROW),
    );
    expect(pendingWire.status).toBe('PENDING');
    expect(pendingWire.affiliateName).toBe('Deleted Partner');
    expect(pendingWire.referenceId).toBe('');
    expect(pendingWire.paidAt).toBe('2026-12-20T09:00:00.000Z');

    const rag = mapPayoutHistoryListToRag([paidWire]);
    expect(rag).toContain('3500000000 INR');
    expect(rag).toContain('COMPLETED');
    expect(mapPayoutHistoryListToRag([])).toContain('No payout records');
  });

  it('escapes LIKE wildcards, filters PAID for COMPLETED, and keeps deterministic id tie-breaker', async () => {
    const queryMock = jest
      .fn()
      .mockResolvedValueOnce([{ total: 1 }])
      .mockResolvedValueOnce([PAID_BIGINT_ROW]);
    const masterDb = {
      getDataSource: jest.fn().mockResolvedValue({ query: queryMock }),
    } as unknown as MasterDataSourceProvider;
    const repo = new SuperadminAffiliatesPayoutHistoryReadRepository(masterDb);
    const service = new SuperadminAffiliatesPayoutHistoryQueryService(repo);

    const res = await service.listPayoutHistory({
      page: 2,
      limit: 10,
      search: '100%_fit\\',
      status: 'COMPLETED',
      sortBy: 'amount',
      sortOrder: 'desc',
    });

    expect(res.message).toBe(SUPERADMIN_PAYOUT_HISTORY_MESSAGES.LOADED);
    expect(res.meta).toEqual({
      total: 1,
      page: 2,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: true,
    });
    expect(queryMock.mock.calls[0]?.[1]).toEqual(['%100\\%\\_fit\\\\%']);
    expect(String(queryMock.mock.calls[0]?.[0])).toContain(`p."status" = 'PAID'`);
    expect(String(queryMock.mock.calls[1]?.[0])).toContain(
      'ORDER BY p."amount_minor" DESC, p."id" ASC',
    );
    expect(queryMock.mock.calls[1]?.[1]).toEqual(['%100\\%\\_fit\\\\%', 10, 10]);
  });
});
