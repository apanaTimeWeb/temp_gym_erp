// RESPONSIBILITY: Unit tests verifying Aadhaar AES-256 encryption, idempotency redaction, authoritative plan pricing, renewals, payments, and DB error bubbling.
// FLOW: Jest -> createMembersDirectoryTestHarness -> verifies happy, security, and failure paths.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  MembersDirectoryConstraintException,
  MembersDirectoryDuplicateException,
  MembersDirectoryEmptyUpdateException,
  MembersDirectoryInvalidDateRangeException,
  MembersDirectoryNotFoundException,
  MembersDirectoryPlanNotFoundException,
  MembersDirectoryQueryFailedException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions';
import { ManagerMembersDirectoryAssignmentsRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-assignments.repository';
import { ManagerMembersDirectoryWriteRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-write.repository';
import { MEMBERS_DIR_SEED_IDS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-tests/fixtures/manager-members-directory-mock-scenarios';
import {
  createMembersDirectoryTestHarness,
  type MembersDirectoryHarnessDeps,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-tests/harness/members-directory.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { TransactionSession } from '@/infrastructure/database/unit-of-work.service';
import type { DataSource, EntityManager } from 'typeorm';

const ACTOR: AuthenticatedActor = {
  userId: MEMBERS_DIR_SEED_IDS.USER_ID,
  role: UserRole.MANAGER,
  deviceSessionId: MEMBERS_DIR_SEED_IDS.SESSION_ID,
  permVersion: 1,
};

const RAW_PLAN = {
  id: MEMBERS_DIR_SEED_IDS.PLAN_ID,
  name: 'Gold',
  duration_days: 30,
  price_minor: 300000,
  price_1_month_minor: 300000,
  price_3_month_minor: 800000,
  price_6_month_minor: 1500000,
  price_12_month_minor: 2800000,
  price_custom_minor: null,
  joining_fee_minor: 50000,
  tax_rate_bps: 1800,
  pt_sessions_included: 2,
  freeze_allowed: true,
};

const RAW_MEMBER = {
  id: MEMBERS_DIR_SEED_IDS.MEMBER_ID,
  member_code: 'MEM-0001',
  full_name: 'Rohan Kulkarni',
  email: 'rohan@gym.com',
  phone: '+919876543210',
  gender: 'MALE',
  date_of_birth: null,
  address: null,
  blood_group: null,
  medical_history: null,
  emergency_contact_name: null,
  emergency_contact_phone: null,
  photo_url: null,
  referral_source: null,
  cached_paid_minor: 300000,
  cached_due_minor: 0,
  status: 'ACTIVE' as const,
  joined_date: '2026-12-01',
  branch_name: 'Koregaon Park',
  plan_id: MEMBERS_DIR_SEED_IDS.PLAN_ID,
  sub_start_date: '2026-12-01',
  sub_end_date: '2026-12-31',
  freeze_until: null,
  created_at: new Date('2026-12-01T08:00:00.000Z'),
  assigned_diet_id: null,
  assigned_workout_id: null,
};

function buildHarness(): { deps: MembersDirectoryHarnessDeps; harness: ReturnType<typeof createMembersDirectoryTestHarness> } {
  const ds = {} as DataSource;
  const mgr = {} as EntityManager;
  const deps: MembersDirectoryHarnessDeps = {
    tenantContext: {
      getGymId: jest.fn().mockReturnValue(MEMBERS_DIR_SEED_IDS.GYM_ID),
      getBranchId: jest.fn().mockReturnValue(MEMBERS_DIR_SEED_IDS.BRANCH_ID),
      getRequestId: jest.fn().mockReturnValue(MEMBERS_DIR_SEED_IDS.REQUEST_ID),
    },
    tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue(ds) },
    unitOfWork: { execute: jest.fn(async (_d: DataSource, work: (s: TransactionSession) => Promise<unknown>) => work({ manager: mgr, onAfterCommit: jest.fn() })) } as MembersDirectoryHarnessDeps['unitOfWork'],
    idempotency: { executeOnce: jest.fn(async (_i: unknown, act: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => { const r = await act(); return { replayed: false, statusCode: r.statusCode, body: r.body }; }) } as MembersDirectoryHarnessDeps['idempotency'],
    aes: { encrypt: jest.fn().mockReturnValue('v1:iv:tag:cipher'), decrypt: jest.fn() },
    readRepo: { findBusinessTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'), findPaginated: jest.fn(), findById: jest.fn(), fetchStats: jest.fn() } as unknown as MembersDirectoryHarnessDeps['readRepo'],
    lookupsRepo: { findActivePlans: jest.fn(), findPlanById: jest.fn(), findBranchTrainers: jest.fn(), findDietPlans: jest.fn(), findWorkoutPlans: jest.fn(), findMemberPayments: jest.fn().mockResolvedValue([]), findMemberAttendance: jest.fn() } as unknown as MembersDirectoryHarnessDeps['lookupsRepo'],
    writeRepo: { createMember: jest.fn(), updateMember: jest.fn(), softDeleteMember: jest.fn(), renewMember: jest.fn() } as unknown as MembersDirectoryHarnessDeps['writeRepo'],
    assignRepo: { recordPayment: jest.fn(), assignDietPlan: jest.fn(), assignWorkoutPlan: jest.fn() } as unknown as MembersDirectoryHarnessDeps['assignRepo'],
  };
  return { deps, harness: createMembersDirectoryTestHarness(deps) };
}

describe('ManagerMembersDirectory — Service & Controller Unit Tests', () => {
  it('encrypts Aadhaar via AES-256-GCM, redacts it from idempotency payload, and computes authoritative plan dueMinor', async () => {
    const { deps, harness } = buildHarness();
    deps.lookupsRepo.findPlanById.mockResolvedValue(RAW_PLAN);
    deps.writeRepo.createMember.mockResolvedValue(MEMBERS_DIR_SEED_IDS.MEMBER_ID);
    deps.readRepo.findById.mockResolvedValue(RAW_MEMBER);

    const res = await harness.orchestrator.createMember(
      ACTOR,
      { name: '<b>Rohan</b>', phone: '+91 98765-43210', aadhaar: '123456789012', planId: MEMBERS_DIR_SEED_IDS.PLAN_ID, billingCycle: 'QUARTERLY', paidAmount: 500000 },
      MEMBERS_DIR_SEED_IDS.IDEMPOTENCY_KEY,
    );
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(deps.aes.encrypt).toHaveBeenCalledWith('123456789012');
    expect(deps.writeRepo.createMember).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ fullName: 'Rohan', aadhaarEncrypted: 'v1:iv:tag:cipher', totalMinor: 800000, dueMinor: 300000 }),
    );
    const idempPayload = JSON.stringify((deps.idempotency.executeOnce.mock.calls[0]?.[0] as { payload: unknown }).payload);
    expect(idempPayload).not.toContain('123456789012');
  });

  it('rejects inverted expiry filter, missing plan, empty PATCH, and maps PG 23505 -> 409', async () => {
    const { deps, harness } = buildHarness();
    await expect(harness.queryService.listMembers({ expiryFrom: '2026-12-31', expiryTo: '2026-12-01' })).rejects.toThrow(MembersDirectoryInvalidDateRangeException);

    deps.lookupsRepo.findPlanById.mockResolvedValue(null);
    await expect(harness.orchestrator.renewMember(ACTOR, MEMBERS_DIR_SEED_IDS.MEMBER_ID, { planId: MEMBERS_DIR_SEED_IDS.PLAN_ID, billingCycle: 'MONTHLY', amountPaid: 0, paymentMethod: 'Cash' }, MEMBERS_DIR_SEED_IDS.IDEMPOTENCY_KEY)).rejects.toThrow(MembersDirectoryPlanNotFoundException);

    await expect(harness.orchestrator.updateMember(ACTOR, MEMBERS_DIR_SEED_IDS.MEMBER_ID, {}, MEMBERS_DIR_SEED_IDS.IDEMPOTENCY_KEY)).rejects.toThrow(MembersDirectoryEmptyUpdateException);

    deps.writeRepo.createMember.mockRejectedValue({ driverError: { code: '23505' } });
    await expect(harness.orchestrator.createMember(ACTOR, { name: 'Dup User', phone: '+919876543210' }, MEMBERS_DIR_SEED_IDS.IDEMPOTENCY_KEY)).rejects.toThrow(MembersDirectoryDuplicateException);
  });

  it('throws 404 for missing member and 500 on DB failure (never fakes empty)', async () => {
    const { deps, harness } = buildHarness();
    deps.readRepo.findById.mockResolvedValue(null);
    await expect(harness.queryService.getMemberById(MEMBERS_DIR_SEED_IDS.MEMBER_ID)).rejects.toThrow(MembersDirectoryNotFoundException);

    deps.readRepo.fetchStats.mockRejectedValue(new Error('PG down'));
    await expect(harness.queryService.getStats()).rejects.toThrow(MembersDirectoryQueryFailedException);
  });

  it('builds canonical PaginationMeta(total, page, limit) without swapped arguments and rejects impossible civil dates', async () => {
    const { deps, harness } = buildHarness();
    deps.readRepo.findPaginated.mockResolvedValue({ rows: [RAW_MEMBER], total: 42 });

    const res = await harness.queryService.listMembers({ page: 2, limit: 10 });
    expect(res.meta).toEqual({
      total: 42,
      page: 2,
      limit: 10,
      totalPages: 5,
      hasNextPage: true,
      hasPrevPage: true,
    });

    await expect(harness.queryService.listMembers({ expiryFrom: '2026-02-31' })).rejects.toThrow(MembersDirectoryInvalidDateRangeException);
    await expect(harness.queryService.listMembers({ expiryTo: '2026-04-31' })).rejects.toThrow(MembersDirectoryInvalidDateRangeException);
    await expect(
      harness.orchestrator.createMember(
        ACTOR,
        { name: 'Bad Date', phone: '+919876543210', dateOfBirth: '2026-02-30' },
        MEMBERS_DIR_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(MembersDirectoryInvalidDateRangeException);
    await expect(
      harness.orchestrator.renewMember(
        ACTOR,
        MEMBERS_DIR_SEED_IDS.MEMBER_ID,
        { planId: MEMBERS_DIR_SEED_IDS.PLAN_ID, billingCycle: 'MONTHLY', amountPaid: 0, paymentMethod: 'CASH', newExpiryDate: '2026-02-31' },
        MEMBERS_DIR_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(MembersDirectoryInvalidDateRangeException);
  });

  it('scopes idempotency keys to gymId:branchId for member mutations', async () => {
    const { deps, harness } = buildHarness();
    deps.writeRepo.createMember.mockResolvedValue(MEMBERS_DIR_SEED_IDS.MEMBER_ID);
    deps.readRepo.findById.mockResolvedValue(RAW_MEMBER);

    await harness.orchestrator.createMember(
      ACTOR,
      { name: 'Branch Scoped', phone: '+919876543210' },
      MEMBERS_DIR_SEED_IDS.IDEMPOTENCY_KEY,
    );
    expect((deps.idempotency.executeOnce.mock.calls[0]?.[0] as { tenantScope: string }).tenantScope).toBe(
      `${MEMBERS_DIR_SEED_IDS.GYM_ID}:${MEMBERS_DIR_SEED_IDS.BRANCH_ID}`,
    );
  });

  it('posts balanced DEBIT/CREDIT ledger_entries on createMember when paidMinor > 0 (CMP-010 / Rule 119)', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: jest.fn(async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('FROM "member_blacklist_entries"') || sql.includes('FROM "members"') || sql.includes('FROM "staff"')) return [];
        if (sql.includes('INSERT INTO "members"')) return [{ id: '11111111-1111-4111-8111-111111111111' }];
        if (sql.includes('INSERT INTO "member_subscriptions"')) return [{ id: '22222222-2222-4222-8222-222222222222' }];
        if (sql.includes('INSERT INTO "payments"')) return [{ id: '33333333-3333-4333-8333-333333333333' }];
        if (sql.includes('FROM "ledger_accounts"')) return params[1] === 'ASSET_BANK' ? [{ id: '44444444-4444-4444-8444-444444444444' }] : [{ id: '55555555-5555-4555-8555-555555555555' }];
        return [];
      }),
      getRepository: jest.fn(() => ({ insert: jest.fn(async () => undefined) })),
    };

    const repo = new ManagerMembersDirectoryWriteRepository();
    await repo.createMember(manager as never, {
      gymId: MEMBERS_DIR_SEED_IDS.GYM_ID,
      branchId: MEMBERS_DIR_SEED_IDS.BRANCH_ID,
      actorId: MEMBERS_DIR_SEED_IDS.USER_ID,
      correlationId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
      ipAddress: null,
      memberCode: 'MEM-LEDGER1',
      fullName: 'Ledger Member',
      email: null,
      phone: '+919876543210',
      gender: 'MALE',
      dateOfBirth: null,
      address: null,
      aadhaarEncrypted: null,
      medicalHistory: null,
      joinedDate: '2026-12-31',
      status: 'ACTIVE',
      paidMinor: 150000,
      dueMinor: 150000,
      planId: MEMBERS_DIR_SEED_IDS.PLAN_ID,
      startDate: '2026-12-31',
      endDate: '2027-01-30',
      totalMinor: 300000,
      paymentMethod: 'UPI',
    });

    const payCall = calls.find((c) => c.sql.includes('INSERT INTO "payments"'));
    expect(payCall?.params[3]).toBe('22222222-2222-4222-8222-222222222222');
    const ledgerCall = calls.find((c) => c.sql.includes('INSERT INTO "ledger_entries"'));
    expect(ledgerCall).toBeDefined();
    expect(ledgerCall?.sql).toContain(`'DEBIT'::"ledger_entry_direction_enum"`);
    expect(ledgerCall?.sql).toContain(`'CREDIT'::"ledger_entry_direction_enum"`);
    expect(ledgerCall?.params).toEqual(expect.arrayContaining(['150000', '33333333-3333-4333-8333-333333333333', 'UPI']));
  });

  it('posts balanced DEBIT/CREDIT ledger_entries on renewMember when paidMinor > 0 (Rule 119)', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: jest.fn(async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('SELECT m."status", m."currency", m."cached_due_minor"')) {
          return [{ status: 'ACTIVE', currency: 'INR', cached_due_minor: 50000, cached_paid_minor: 100000, is_blacklisted: false }];
        }
        if (sql.includes('INSERT INTO "member_subscriptions"')) return [{ id: '22222222-2222-4222-8222-222222222229' }];
        if (sql.includes('INSERT INTO "payments"')) return [{ id: '33333333-3333-4333-8333-333333333339' }];
        if (sql.includes('FROM "ledger_accounts"')) return params[1] === 'ASSET_CASH' ? [{ id: '44444444-4444-4444-8444-444444444449' }] : [{ id: '55555555-5555-4555-8555-555555555559' }];
        return [];
      }),
      getRepository: jest.fn(() => ({ insert: jest.fn(async () => undefined) })),
    };

    const repo = new ManagerMembersDirectoryWriteRepository();
    await repo.renewMember(
      manager as never,
      {
        gymId: MEMBERS_DIR_SEED_IDS.GYM_ID,
        branchId: MEMBERS_DIR_SEED_IDS.BRANCH_ID,
        actorId: MEMBERS_DIR_SEED_IDS.USER_ID,
        correlationId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
        ipAddress: null,
      },
      {
        memberId: MEMBERS_DIR_SEED_IDS.MEMBER_ID,
        planId: MEMBERS_DIR_SEED_IDS.PLAN_ID,
        totalMinor: 300000,
        paidMinor: 200000,
        paymentMethod: 'CASH',
        startDate: '2026-12-31',
        endDate: '2027-01-30',
      },
    );

    const payCall = calls.find((c) => c.sql.includes('INSERT INTO "payments"'));
    expect(payCall?.params[3]).toBe('22222222-2222-4222-8222-222222222229');
    const ledgerCall = calls.find((c) => c.sql.includes('INSERT INTO "ledger_entries"'));
    expect(ledgerCall).toBeDefined();
    expect(ledgerCall?.sql).toContain(`'DEBIT'::"ledger_entry_direction_enum"`);
    expect(ledgerCall?.sql).toContain(`'CREDIT'::"ledger_entry_direction_enum"`);
    expect(ledgerCall?.params).toEqual(expect.arrayContaining(['200000', '33333333-3333-4333-8333-333333333339', 'CASH']));
  });

  it('posts balanced DEBIT/CREDIT ledger_entries on recordPayment (Rule 119)', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: jest.fn(async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('SELECT m."id", m."status"')) {
          return [{ id: MEMBERS_DIR_SEED_IDS.MEMBER_ID, status: 'ACTIVE', currency: 'USD', cached_due_minor: 150000, cached_paid_minor: 50000, is_blacklisted: false }];
        }
        if (sql.includes('INSERT INTO "payments"')) return [{ id: '33333333-3333-4333-8333-333333333340', amount_minor: 75000 }];
        if (sql.includes('FROM "ledger_accounts"')) return params[1] === 'ASSET_CASH' ? [{ id: '44444444-4444-4444-8444-444444444440' }] : [{ id: '55555555-5555-4555-8555-555555555540' }];
        return [];
      }),
      getRepository: jest.fn(() => ({ insert: jest.fn(async () => undefined) })),
    };

    const repo = new ManagerMembersDirectoryAssignmentsRepository();
    await repo.recordPayment(
      manager as never,
      {
        gymId: MEMBERS_DIR_SEED_IDS.GYM_ID,
        branchId: MEMBERS_DIR_SEED_IDS.BRANCH_ID,
        actorId: MEMBERS_DIR_SEED_IDS.USER_ID,
        correlationId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
        ipAddress: null,
      },
      { memberId: MEMBERS_DIR_SEED_IDS.MEMBER_ID, amountMinor: 75000, method: 'CASH', notes: 'Balance due' },
    );

    const ledgerCall = calls.find((c) => c.sql.includes('INSERT INTO "ledger_entries"'));
    expect(ledgerCall).toBeDefined();
    expect(ledgerCall?.sql).toContain(`'DEBIT'::"ledger_entry_direction_enum"`);
    expect(ledgerCall?.sql).toContain(`'CREDIT'::"ledger_entry_direction_enum"`);
    expect(ledgerCall?.params).toEqual(expect.arrayContaining(['75000', '33333333-3333-4333-8333-333333333340', 'CASH', 'Balance due']));
  });

  it('rejects createMember overpayment / paid-without-plan and recordPayment non-positive amounts at repo boundary', async () => {
    const query = jest.fn(async () => []);
    const scope = {
      gymId: MEMBERS_DIR_SEED_IDS.GYM_ID,
      branchId: MEMBERS_DIR_SEED_IDS.BRANCH_ID,
      actorId: MEMBERS_DIR_SEED_IDS.USER_ID,
      correlationId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
      ipAddress: null,
    };

    const writeRepo = new ManagerMembersDirectoryWriteRepository();
    await expect(
      writeRepo.createMember({ query } as never, {
        ...scope,
        memberCode: 'MEM-OVERPAY',
        fullName: 'Overpay Member',
        email: null,
        phone: '+919876543219',
        gender: 'MALE',
        dateOfBirth: null,
        address: null,
        aadhaarEncrypted: null,
        medicalHistory: null,
        joinedDate: '2026-12-31',
        status: 'ACTIVE',
        paidMinor: 50000,
        dueMinor: 0,
        planId: null,
        startDate: '2026-12-31',
        endDate: '2027-01-30',
        totalMinor: 0,
        paymentMethod: 'CASH',
      }),
    ).rejects.toThrow(MembersDirectoryConstraintException);

    const assignRepo = new ManagerMembersDirectoryAssignmentsRepository();
    await expect(
      assignRepo.recordPayment({ query } as never, scope, {
        memberId: MEMBERS_DIR_SEED_IDS.MEMBER_ID,
        amountMinor: 0,
        method: 'CASH',
        notes: null,
      }),
    ).rejects.toThrow(MembersDirectoryConstraintException);
    expect(query).not.toHaveBeenCalled();
  });

  it('blocks renewMember and updateMember unban when active blacklist entry exists and skips no-op PATCH audit (BUG-0412, BUG-0414)', async () => {
    const scope = {
      gymId: MEMBERS_DIR_SEED_IDS.GYM_ID,
      branchId: MEMBERS_DIR_SEED_IDS.BRANCH_ID,
      actorId: MEMBERS_DIR_SEED_IDS.USER_ID,
      correlationId: MEMBERS_DIR_SEED_IDS.REQUEST_ID,
      ipAddress: null,
    };
    const repo = new ManagerMembersDirectoryWriteRepository();
    const blMgr = {
      query: jest.fn(async () => [{ status: 'ACTIVE', cached_due_minor: 0, cached_paid_minor: 0, is_blacklisted: true, __is_blacklisted: true }]),
      getRepository: jest.fn(() => ({ insert: jest.fn(async () => undefined) })),
    };
    await expect(
      repo.renewMember(blMgr as never, scope, {
        memberId: MEMBERS_DIR_SEED_IDS.MEMBER_ID,
        planId: MEMBERS_DIR_SEED_IDS.PLAN_ID,
        totalMinor: 300000,
        paidMinor: 0,
        paymentMethod: 'CASH',
        startDate: '2027-01-01',
        endDate: '2027-01-31',
      }),
    ).rejects.toThrow('Blacklisted members cannot be renewed.');
    await expect(
      repo.updateMember(blMgr as never, scope, MEMBERS_DIR_SEED_IDS.MEMBER_ID, { status: 'ACTIVE' }),
    ).rejects.toThrow('Blacklisted member status cannot be changed here.');

    const insertSpy = jest.fn(async () => undefined);
    const noopMgr = {
      query: jest.fn(async () => [{ status: 'ACTIVE', address: 'Sector 62', __is_blacklisted: false }]),
      getRepository: jest.fn(() => ({ insert: insertSpy })),
    };
    await repo.updateMember(noopMgr as never, scope, MEMBERS_DIR_SEED_IDS.MEMBER_ID, { address: 'Sector 62' });
    expect(noopMgr.query).toHaveBeenCalledTimes(1);
    expect(insertSpy).not.toHaveBeenCalled();
  });
});
