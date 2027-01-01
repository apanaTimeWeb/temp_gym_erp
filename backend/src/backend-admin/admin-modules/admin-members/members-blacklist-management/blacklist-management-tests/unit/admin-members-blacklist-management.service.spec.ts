// RESPONSIBILITY: Unit tests for blacklist masking, scope invariants, tenant isolation, duplicate 409, toggle/propagate/remove, afterCommit cache invalidation, and RAG.
// FLOW: Jest -> createBlacklistHarness() -> deterministic assertions (zero skipped or fake tests).

import { HttpStatus } from '@nestjs/common';

import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import {
  BLACKLIST_ERROR_CODES,
  BLACKLIST_EVENTS,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';
import {
  computeTenantMonthBounds,
  normalizeScopeBranches,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-domain/admin-members-blacklist-management.domain';
import {
  BlacklistAlreadyExistsException,
  BlacklistBranchNotFoundException,
  BlacklistInvalidBranchIdException,
  BlacklistInvalidIdException,
  BlacklistInvalidReasonException,
  BlacklistInvalidScopeBranchesException,
  BlacklistMemberNotFoundException,
  BlacklistNotFoundException,
  BlacklistQueryFailedException,
  BlacklistUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-exceptions/admin-members-blacklist-management.exceptions';
import {
  mapBlacklistKpisToRag,
  mapBlacklistListToRag,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-mappers/admin-members-blacklist-management-rag.mapper';
import { BlacklistScope } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';
import { BLACKLIST_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-tests/fixtures/admin-members-blacklist-management-mock-scenarios';
import { createBlacklistHarness } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-tests/harness/members-blacklist-management.harness';

import type { RawBlacklistRow } from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-types/admin-members-blacklist-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const ENTRY_ID = '44444444-4444-4444-8444-444444444444';
const REQ_ID = '55555555-5555-4555-8555-555555555555';
const IDEM_KEY = '66666666-6666-4666-8666-666666666666';

const ACTOR: AuthenticatedActor = {
  userId: '77777777-7777-4777-8777-777777777777',
  role: 'ADMIN' as AuthenticatedActor['role'],
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

function makeRawRow(overrides: Partial<RawBlacklistRow> = {}): RawBlacklistRow {
  return {
    id: ENTRY_ID,
    gym_id: GYM_ID,
    branch_id: BRANCH_ID,
    member_id: MEMBER_ID,
    member_code: 'MEM-101',
    member_name: 'Rajan Test',
    member_phone: '9876543210',
    member_email: 'rajan@example.com',
    reason: 'Repeated physical altercation with staff',
    blacklisted_by_user_id: ACTOR.userId,
    blacklisted_by_label: 'ADMIN',
    scope: BlacklistScope.SPECIFIC,
    assigned_branch_ids: [BRANCH_ID],
    assigned_branch_names: ['Downtown Main'],
    is_active: true,
    lifted_at: null,
    created_at: new Date('2026-12-23T05:00:00Z'),
    history: [{ action: 'ADDED', actor: 'ADMIN', timestamp: '2026-12-23T05:00:00.000Z', note: 'Added' }],
    ...overrides,
  };
}

function makeMockRes(): { res: Response; status: jest.Mock; setHeader: jest.Mock } {
  const status = jest.fn();
  const setHeader = jest.fn();
  return { res: { status, setHeader } as unknown as Response, status, setHeader };
}

describe('AdminMembersBlacklistManagement Unit & Orchestrator Tests', () => {
  it('masks contact PII in list view and strips PII in RAG markdown', async () => {
    const readRepo = { findPaginated: jest.fn().mockResolvedValue({ rows: [makeRawRow()], total: 1 }) };
    const redisCache = {
      buildKey: jest.fn().mockReturnValue('k'),
      get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
      set: jest.fn().mockResolvedValue(undefined),
    };
    const { queryController } = await createBlacklistHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      readRepo,
      redisCache,
    });

    const res = await queryController.fetchBlacklist(ACTOR, { page: 1, limit: 10, search: '9876543210' });
    expect(res.data[0]?.memberPhone).toBe('98****3210');
    expect(res.data[0]?.memberEmail).toBe('r***@example.com');
    expect(redisCache.buildKey.mock.calls[1]?.[2]).not.toContain('9876543210');
    const rag = mapBlacklistListToRag(res.data);
    expect(rag).not.toContain('9876543210');
    expect(rag).not.toContain('rajan@example.com');
    expect(mapBlacklistKpisToRag({ totalBlacklisted: 2, globalBans: 1, gymSpecificBans: 1, addedThisMonth: 1 })).toContain('Global Bans: 1');
  });

  it('rejects unauth, bad branch alias, invalid scope/branch combinations, and masks DB errors', async () => {
    const readRepo = { findPaginated: jest.fn().mockRejectedValue(new Error('secret db string')) };
    const redisCache = {
      buildKey: jest.fn().mockReturnValue('k'),
      get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
      set: jest.fn().mockResolvedValue(undefined),
    };
    const { queryController } = await createBlacklistHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      readRepo,
      redisCache,
    });

    await expect(queryController.fetchBlacklist(undefined, {})).rejects.toBeInstanceOf(BlacklistUnauthenticatedException);
    await expect(queryController.fetchBlacklist(ACTOR, { gymId: 'not-a-uuid' })).rejects.toBeInstanceOf(BlacklistInvalidBranchIdException);
    await expect(queryController.fetchBlacklist(ACTOR, {})).rejects.toBeInstanceOf(BlacklistQueryFailedException);

    expect(normalizeScopeBranches(BlacklistScope.GLOBAL, ['all'])).toEqual(['all']);
    expect(() => normalizeScopeBranches(BlacklistScope.GLOBAL, [BRANCH_ID])).toThrow(BlacklistInvalidScopeBranchesException);
    expect(() => normalizeScopeBranches(BlacklistScope.SPECIFIC, ['all'])).toThrow(BlacklistInvalidScopeBranchesException);
    expect(() => normalizeScopeBranches(BlacklistScope.SPECIFIC, [])).toThrow(BlacklistInvalidScopeBranchesException);
  });

  it('creates blacklist entry atomically with outbox event, afterCommit cache invalidation, and replay header', async () => {
    const afterCommit: Array<() => Promise<void> | void> = [];
    const readRepo = {
      findMemberRef: jest.fn().mockResolvedValue({ id: MEMBER_ID, branch_id: BRANCH_ID, full_name: 'Rajan Test' }),
      findBranchRefs: jest.fn().mockResolvedValue([{ id: BRANCH_ID, name: 'Downtown Main' }]),
      findById: jest.fn().mockResolvedValue(makeRawRow()),
    };
    const writeRepo = {
      insertEntry: jest.fn().mockResolvedValue(ENTRY_ID),
      recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
    };
    const unitOfWork = {
      execute: jest.fn().mockImplementation(async (_ds: unknown, fn: (s: { manager: unknown; onAfterCommit: (h: () => Promise<void> | void) => void }) => Promise<unknown>) => {
        const out = await fn({ manager: {}, onAfterCommit: (h) => afterCommit.push(h) });
        for (const h of afterCommit) await h();
        return out;
      }),
    };
    const idempotency = {
      executeOnce: jest
        .fn()
        .mockImplementationOnce(async (_in: unknown, act: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => ({ replayed: false, ...(await act()) }))
        .mockResolvedValueOnce({ replayed: true, statusCode: HttpStatus.CREATED, body: { success: true, message: 'ok', data: makeRawRow(), requestId: REQ_ID } }),
    };
    const redisCache = {
      buildKey: jest.fn((ns: string, g: string, id: string) => `${ns}:${g}:${id}`),
      delMany: jest.fn().mockResolvedValue(undefined),
      set: jest.fn().mockResolvedValue(undefined),
    };
    const { commandController } = await createBlacklistHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      unitOfWork, idempotency, readRepo, writeRepo, redisCache,
    });

    const firstRes = makeMockRes();
    await commandController.addToBlacklist(ACTOR, {
      memberId: MEMBER_ID, reason: 'Repeated policy violations reported', scope: BlacklistScope.SPECIFIC, assignedGyms: [BRANCH_ID],
    }, IDEM_KEY, undefined, firstRes.res);
    expect(firstRes.status).toHaveBeenCalledWith(201);
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ eventName: BLACKLIST_EVENTS.ADDED, gymId: GYM_ID }),
    );
    expect(redisCache.delMany).toHaveBeenCalledTimes(1);
    expect(redisCache.set).toHaveBeenCalledTimes(1);

    const secondRes = makeMockRes();
    await commandController.addToBlacklist(ACTOR, {
      memberId: MEMBER_ID, reason: 'Repeated policy violations reported', scope: BlacklistScope.SPECIFIC, assignedGyms: [BRANCH_ID],
    }, IDEM_KEY, undefined, secondRes.res);
    expect(secondRes.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
  });

  it('rejects cross-tenant member/branch, duplicate 23505, and missing entry on toggle/propagate/remove', async () => {
    const readRepo = {
      findMemberRef: jest.fn().mockResolvedValueOnce(null).mockResolvedValue({ id: MEMBER_ID, branch_id: BRANCH_ID, full_name: 'X' }),
      findBranchRefs: jest.fn().mockResolvedValueOnce([]).mockResolvedValue([{ id: BRANCH_ID, name: 'B' }]),
    };
    const writeRepo = {
      insertEntry: jest.fn().mockRejectedValue({ code: '23505' }),
      lockActiveById: jest.fn().mockResolvedValue(null),
    };
    const unitOfWork = {
      execute: jest.fn().mockImplementation(async (_ds: unknown, fn: (s: { manager: unknown; onAfterCommit: () => void }) => Promise<unknown>) =>
        fn({ manager: {}, onAfterCommit: () => undefined }),
      ),
    };
    const idempotency = {
      executeOnce: jest.fn().mockImplementation(async (_in: unknown, act: () => Promise<unknown>) => act()),
    };
    const { commandController } = await createBlacklistHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      unitOfWork, idempotency, readRepo, writeRepo,
    });

    const dto = { memberId: MEMBER_ID, reason: 'Repeated violence incident', scope: BlacklistScope.SPECIFIC, assignedGyms: [BRANCH_ID] };
    await expect(commandController.addToBlacklist(ACTOR, dto, IDEM_KEY, undefined, makeMockRes().res)).rejects.toBeInstanceOf(BlacklistMemberNotFoundException);
    await expect(commandController.addToBlacklist(ACTOR, dto, IDEM_KEY, undefined, makeMockRes().res)).rejects.toBeInstanceOf(BlacklistBranchNotFoundException);
    await expect(commandController.addToBlacklist(ACTOR, dto, IDEM_KEY, undefined, makeMockRes().res)).rejects.toBeInstanceOf(BlacklistAlreadyExistsException);
    await expect(commandController.toggleBlacklist(ACTOR, 'bad-id', IDEM_KEY, undefined, makeMockRes().res)).rejects.toBeInstanceOf(BlacklistInvalidIdException);
    await expect(commandController.toggleBlacklist(ACTOR, ENTRY_ID, IDEM_KEY, undefined, makeMockRes().res)).rejects.toBeInstanceOf(BlacklistNotFoundException);
    await expect(commandController.propagateToAllBranches(ACTOR, ENTRY_ID, IDEM_KEY, undefined, makeMockRes().res)).rejects.toBeInstanceOf(BlacklistNotFoundException);
    await expect(commandController.removeFromBlacklist(ACTOR, ENTRY_ID, IDEM_KEY, undefined, makeMockRes().res)).rejects.toBeInstanceOf(BlacklistNotFoundException);
    await expect(commandController.addToBlacklist(ACTOR, { ...dto, reason: '<b>short</b>' }, IDEM_KEY, undefined, makeMockRes().res)).rejects.toBeInstanceOf(BlacklistInvalidReasonException);
  });

  it('computes tenant timezone month bounds and verifies all 8 mock scenarios', () => {
    const ist = computeTenantMonthBounds(new Date('2026-01-31T20:00:00Z'), 'Asia/Kolkata');
    expect(ist).toEqual({ monthStart: '2026-02-01', monthEnd: '2026-02-28' });
    expect(Object.keys(BLACKLIST_MOCK_SCENARIOS)).toEqual(
      expect.arrayContaining(['ACTIVE', 'EMPTY', 'UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'VALIDATION_ERROR', 'SERVER_500', 'TIMEOUT']),
    );
    expect(BLACKLIST_MOCK_SCENARIOS.SERVER_500.errorCode).toBe(BLACKLIST_ERROR_CODES.QUERY_FAILED);
  });
});
