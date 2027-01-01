// RESPONSIBILITY: Unit tests for affiliate orchestrator, crypto masking, pg tuple handling, payout bounds, and error mapping (Gate 8).
// FLOW: Jest -> Orchestrator + CryptoService + Write/Payout repos (mocked EntityManager/DataSource) -> strict behavioral assertions.

import { HttpStatus } from '@nestjs/common';

import {
  PAYOUT_TABLE_INT4_MAX,
  SUPERADMIN_AFFILIATES_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';
import {
  SuperadminAffiliateDuplicateException,
  SuperadminAffiliateInvalidContentException,
  SuperadminAffiliateInvalidDateRangeException,
  SuperadminAffiliateNoPendingPayoutException,
  SuperadminAffiliateNotFoundException,
  SuperadminAffiliatePayoutLimitExceededException,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-exceptions/superadmin-affiliates-management.exceptions';
import { mapAffiliateToRag } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-mappers/superadmin-affiliates-management-rag.mapper';
import { SuperadminAffiliatesMapper } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-mappers/superadmin-affiliates-management.mapper';
import { SuperadminAffiliatesManagementPayoutRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/superadmin-affiliates-management-payout.repository';
import { SuperadminAffiliatesManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/superadmin-affiliates-management-read.repository';
import { SuperadminAffiliatesManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/superadmin-affiliates-management-write.repository';
import { SuperadminAffiliatesManagementCryptoService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-services/superadmin-affiliates-management-crypto.service';
import { SuperadminAffiliatesManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-services/superadmin-affiliates-management-orchestrator.service';
import { SuperadminAffiliatesManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-services/superadmin-affiliates-management-query.service';

import type { RawPlatformAffiliateRow } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-types/superadmin-affiliates-management.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { EntityManager } from 'typeorm';

const AFF_ID = '22222222-2222-4222-8222-222222222201';
const ACTOR_ID = '11111111-1111-4111-8111-111111111101';
const IDEM_KEY = '33333333-3333-4333-8333-333333333301';

const BASE_ROW: RawPlatformAffiliateRow = {
  id: AFF_ID,
  code: 'FITGROW26',
  name: 'Fitness Growth',
  email: 'partner@example.test',
  phone: null,
  currency: 'INR',
  commission_bps: 1250,
  total_referred: 4,
  referral_count: 10,
  commission_earned_minor: '150000',
  pending_payout_minor: '45000',
  payout_details_encrypted: 'v1:enc:HDFC-1234567890',
  status: 'ACTIVE',
  created_at: new Date('2026-01-10T00:00:00.000Z'),
  updated_at: new Date('2026-01-10T00:00:00.000Z'),
};

function makeManager(queryImpl: jest.Mock): EntityManager & { _insert: jest.Mock } {
  const insert = jest.fn().mockResolvedValue(undefined);
  return {
    query: queryImpl,
    getRepository: jest.fn(() => ({ insert })),
    _insert: insert,
  } as unknown as EntityManager & { _insert: jest.Mock };
}

describe('SuperadminAffiliatesManagement unit suite', () => {
  const aesStub = {
    encrypt: jest.fn((v: string) => `v1:enc:${v}`),
    decrypt: jest.fn((v: string) => v.replace(/^v1:enc:/, '')),
  } as unknown as AesEncryptionService;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('masks plain and JSON bank details and never leaks raw email/account in RAG output', () => {
    const crypto = new SuperadminAffiliatesManagementCryptoService(aesStub);
    expect(crypto.decryptAndMask('v1:enc:HDFC 1234567890')).toBe('****7890');
    expect(crypto.decryptAndMask('v1:enc:{"accountNumber":"9876543210","ifsc":"HDFC0001"}')).toBe(
      '****3210',
    );

    const wire = SuperadminAffiliatesMapper.toWire(
      SuperadminAffiliatesMapper.toDomain({ ...BASE_ROW, status: 'PAUSED' }, '****7890'),
    );
    expect(wire.status).toBe('INACTIVE');
    expect(wire.commissionRate).toBe(12.5);
    expect(wire.conversionRate).toBe(40);
    const rag = mapAffiliateToRag(wire);
    expect(rag).not.toContain('partner@example.test');
    expect(rag).not.toContain('1234567890');
  });

  it('preserves existing encrypted payout details on blank or masked update and rejects masked sentinel on create', () => {
    const crypto = new SuperadminAffiliatesManagementCryptoService(aesStub);
    expect(crypto.resolveEncryptedPayout('', undefined, false)).toEqual({
      ciphertext: undefined,
      digest: null,
    });
    expect(crypto.resolveEncryptedPayout('****7890', undefined, false)).toEqual({
      ciphertext: undefined,
      digest: null,
    });
    expect(() => crypto.resolveEncryptedPayout('****7890', undefined, true)).toThrow(
      SuperadminAffiliateInvalidContentException,
    );
    const encrypted = crypto.resolveEncryptedPayout('', { accountNumber: '1122334455' }, true);
    expect(encrypted.ciphertext).toContain('v1:enc:');
    expect(encrypted.digest).toHaveLength(64);
  });

  it('handles pg [rows, affectedCount] tuple safely on write and maps PG 23505 to 409 conflict', async () => {
    const repo = new SuperadminAffiliatesManagementWriteRepository();
    const okManager = makeManager(jest.fn().mockResolvedValue([[BASE_ROW], 1]));
    const created = await repo.createAffiliate(okManager, {
      code: 'FITGROW26',
      name: 'Fitness Growth',
      email: 'partner@example.test',
      currency: 'INR',
      commissionBps: 1250,
      payoutDetailsEncrypted: 'v1:enc:HDFC-1234567890',
      actorId: ACTOR_ID,
      correlationId: 'req-1',
      ipAddress: null,
    });
    expect(created.id).toBe(AFF_ID);
    expect(okManager._insert).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(okManager._insert.mock.calls)).not.toContain('HDFC-1234567890');

    const dupManager = makeManager(jest.fn().mockRejectedValue({ driverError: { code: '23505' } }));
    await expect(
      repo.createAffiliate(dupManager, {
        code: 'FITGROW26',
        name: 'Fitness Growth',
        email: 'partner@example.test',
        currency: 'INR',
        commissionBps: 1000,
        payoutDetailsEncrypted: null,
        actorId: ACTOR_ID,
        correlationId: 'req-2',
        ipAddress: null,
      }),
    ).rejects.toBeInstanceOf(SuperadminAffiliateDuplicateException);

    const statusNotFoundQuery = jest.fn().mockResolvedValueOnce([[], 0]);
    await expect(
      repo.updateStatus(makeManager(statusNotFoundQuery), {
        id: AFF_ID,
        status: 'INACTIVE',
        actorId: ACTOR_ID,
        correlationId: 'req-status-404',
        ipAddress: null,
      }),
    ).rejects.toBeInstanceOf(SuperadminAffiliateNotFoundException);

    const statusQuery = jest
      .fn()
      .mockResolvedValueOnce([[{ id: AFF_ID, status: 'ACTIVE' }], 1])
      .mockResolvedValueOnce([[], 0]);
    await expect(
      repo.updateStatus(makeManager(statusQuery), {
        id: AFF_ID,
        status: 'INACTIVE',
        actorId: ACTOR_ID,
        correlationId: 'req-status-update-404',
        ipAddress: null,
      }),
    ).rejects.toBeInstanceOf(SuperadminAffiliateNotFoundException);
    expect(statusQuery).toHaveBeenLastCalledWith(
      expect.stringContaining('::plat_aff_status_enum'),
      [AFF_ID, 'INACTIVE', expect.any(Date)],
    );

    const deleteQuery = jest.fn().mockResolvedValueOnce([[], 0]);
    await expect(
      repo.softDelete(makeManager(deleteQuery), {
        id: AFF_ID,
        actorId: ACTOR_ID,
        correlationId: 'req-del-404',
        ipAddress: null,
      }),
    ).rejects.toBeInstanceOf(SuperadminAffiliateNotFoundException);
  });

  it('enforces row-locked payout guards for missing, zero pending, int4 overflow, and pg tuple return', async () => {
    const repo = new SuperadminAffiliatesManagementPayoutRepository();

    await expect(
      repo.payPendingCommission(makeManager(jest.fn().mockResolvedValueOnce([])), {
        id: AFF_ID,
        actorId: ACTOR_ID,
        correlationId: 'req-m',
        ipAddress: null,
      }),
    ).rejects.toBeInstanceOf(SuperadminAffiliateNotFoundException);

    await expect(
      repo.payPendingCommission(
        makeManager(
          jest
            .fn()
            .mockResolvedValueOnce([{ id: AFF_ID, currency: 'INR', pending_payout_minor: '0' }]),
        ),
        { id: AFF_ID, actorId: ACTOR_ID, correlationId: 'req-z', ipAddress: null },
      ),
    ).rejects.toBeInstanceOf(SuperadminAffiliateNoPendingPayoutException);

    await expect(
      repo.payPendingCommission(
        makeManager(
          jest.fn().mockResolvedValueOnce([
            {
              id: AFF_ID,
              currency: 'INR',
              pending_payout_minor: String(PAYOUT_TABLE_INT4_MAX + 1),
            },
          ]),
        ),
        { id: AFF_ID, actorId: ACTOR_ID, correlationId: 'req-o', ipAddress: null },
      ),
    ).rejects.toBeInstanceOf(SuperadminAffiliatePayoutLimitExceededException);

    const happyManager = makeManager(
      jest
        .fn()
        .mockResolvedValueOnce([{ id: AFF_ID, currency: 'INR', pending_payout_minor: '45000' }])
        .mockResolvedValueOnce([[{ ...BASE_ROW, pending_payout_minor: '0' }], 1])
        .mockResolvedValueOnce([[{ id: '44444444-4444-4444-8444-444444444401' }], 1]),
    );
    const paid = await repo.payPendingCommission(happyManager, {
      id: AFF_ID,
      actorId: ACTOR_ID,
      correlationId: 'req-p',
      ipAddress: null,
    });
    expect(paid.amountMinor).toBe(45000);
    expect(paid.row.pending_payout_minor).toBe('0');
    expect(paid.payoutId).toBe('44444444-4444-4444-8444-444444444401');
  });

  it('hashes payoutDetails before idempotency fingerprinting and rejects invalid/inverted date filters', async () => {
    const readRepo = {
      listAffiliates: jest.fn(),
      findById: jest.fn(),
    } as unknown as SuperadminAffiliatesManagementReadRepository;
    const writeRepo = {
      createAffiliate: jest.fn(
        async (_m: unknown, input: { payoutDetailsEncrypted: string | null }) => ({
          ...BASE_ROW,
          payout_details_encrypted: input.payoutDetailsEncrypted,
        }),
      ),
      updateAffiliate: jest.fn(),
      updateStatus: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as SuperadminAffiliatesManagementWriteRepository;
    const payoutRepo = {} as SuperadminAffiliatesManagementPayoutRepository;
    const capturedPayloads: unknown[] = [];
    const idempotency = {
      executeOnce: jest.fn(
        async (
          input: { payload: unknown },
          action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>,
        ) => {
          capturedPayloads.push(input.payload);
          const result = await action();
          return { replayed: false, ...result };
        },
      ),
    } as unknown as IdempotencyService;
    const unitOfWork = {
      execute: jest.fn(
        async (_ds: unknown, fn: (s: { manager: EntityManager }) => Promise<unknown>) =>
          fn({ manager: {} as EntityManager }),
      ),
    } as unknown as UnitOfWorkService;
    const masterDb = {
      getDataSource: jest.fn().mockResolvedValue({}),
    } as unknown as MasterDataSourceProvider;
    const tenantContext = {
      getRequestId: jest.fn(() => 'req-orch-1'),
    } as unknown as TenantContextService;

    const crypto = new SuperadminAffiliatesManagementCryptoService(aesStub);
    const queryService = new SuperadminAffiliatesManagementQueryService(crypto, readRepo);
    const orchestrator = new SuperadminAffiliatesManagementOrchestratorService(
      masterDb,
      unitOfWork,
      idempotency,
      crypto,
      tenantContext,
      writeRepo,
      payoutRepo,
    );

    await expect(queryService.listAffiliates({ startDate: '2026-02-31' })).rejects.toBeInstanceOf(
      SuperadminAffiliateInvalidDateRangeException,
    );
    await expect(
      queryService.listAffiliates({ startDate: '2026-05-01', endDate: '2026-04-01' }),
    ).rejects.toBeInstanceOf(SuperadminAffiliateInvalidDateRangeException);

    const created = await orchestrator.createAffiliate(
      ACTOR_ID,
      {
        name: '  Fitness Growth  ',
        email: 'Partner@Example.test',
        referralCode: 'FITGROW26',
        commissionRate: 12.5,
        payoutDetails: 'SECRET-ACC-999988887777',
      },
      IDEM_KEY,
    );
    expect(created.statusCode).toBe(HttpStatus.CREATED);
    expect(created.body.message).toBe(SUPERADMIN_AFFILIATES_MESSAGES.CREATED);
    expect(created.body.data.bankDetails).toBe('****7777');
    expect(JSON.stringify(capturedPayloads)).not.toContain('999988887777');
  });
});
