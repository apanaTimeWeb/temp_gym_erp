// RESPONSIBILITY: Unit tests verifying churned-member minor-unit math, KPIs, PII masking, tenant isolation, validation, and idempotent win-back queuing.
// FLOW: Jest -> communications-churn-recovery harness -> zero live PG/Redis required.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { MANAGER_COMM_CHURN_RECOVERY_EVENTS } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery-events.constants';
import {
  ChurnRecoveryContactMissingException,
  ChurnRecoveryInvalidMemberIdException,
  ChurnRecoveryMemberNotFoundException,
  ChurnRecoverySubjectRequiredException,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-exceptions/manager-communications-churn-recovery.exceptions';
import {
  mapChurnedMembersToRag,
  mapChurnKpisToRag,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-mappers/manager-communications-churn-recovery-rag.mapper';
import {
  toChurnedMemberWire,
  toChurnKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-mappers/manager-communications-churn-recovery.mapper';
import { ManagerCommChurnRecoveryReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/manager-communications-churn-recovery-read.repository';
import {
  WinBackChannel,
  WinBackOutreachStatus,
  WinBackTemplateTier,
  type WinBackOutreachEntity,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/win-back-outreach.entity';
import { CHURN_RECOVERY_SEED_IDS } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-tests/fixtures/manager-communications-churn-recovery-mock-scenarios';
import {
  createChurnRecoveryTestHarness,
  type ChurnRecoveryHarnessDeps,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-tests/harness/communications-churn-recovery.harness';

import type { SendWinBackMessageDto } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-dto/manager-communications-churn-recovery-write.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: CHURN_RECOVERY_SEED_IDS.ACTOR_ID,
  role: UserRole.MANAGER,
  deviceSessionId: '99999999-9999-4999-8999-999999999999',
  permVersion: 1,
};

function buildDeps(): ChurnRecoveryHarnessDeps {
  const afterCommitHooks: Array<() => Promise<void> | void> = [];
  return {
    tenantContext: {
      getGymId: jest.fn(() => CHURN_RECOVERY_SEED_IDS.GYM_ID),
      getBranchId: jest.fn(() => CHURN_RECOVERY_SEED_IDS.BRANCH_ID),
      getRequestId: jest.fn(() => CHURN_RECOVERY_SEED_IDS.REQUEST_ID),
    },
    tenantDbManager: {
      getCurrentTenantDataSource: jest.fn(async () => ({ manager: {} } as never)),
    },
    unitOfWork: {
      execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown; onAfterCommit: (hook: () => Promise<void> | void) => void }) => Promise<unknown>) => {
        const result = await work({
          manager: {},
          onAfterCommit: (hook) => {
            afterCommitHooks.push(hook);
          },
        });
        for (const hook of afterCommitHooks) await hook();
        return result;
      }),
    },
    idempotency: {
      executeOnce: jest.fn(async (_input: unknown, action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => ({
        replayed: false,
        ...(await action()),
      })),
    },
    redisCache: {
      buildKey: jest.fn((ns: string, scope: string, id: string) => `${ns}:${scope}:${id}`),
      get: jest.fn(async () => ({ status: 'MISS' as const, value: null })),
      set: jest.fn(async () => undefined),
      delMany: jest.fn(async () => undefined),
    },
    readRepo: {
      findChurnedMembers: jest.fn(),
      findAllForKpis: jest.fn(),
      findMemberForWinBack: jest.fn(),
      findOutreachById: jest.fn(),
      findTenantTimezone: jest.fn(async () => 'Asia/Kolkata'),
    },
    writeRepo: {
      insertOutreach: jest.fn(async () => CHURN_RECOVERY_SEED_IDS.OUTREACH_ID),
      recordEventAndAudit: jest.fn(async () => undefined),
    },
  } as unknown as ChurnRecoveryHarnessDeps;
}

function buildValidDto(overrides: Partial<SendWinBackMessageDto> = {}): SendWinBackMessageDto {
  return {
    memberId: CHURN_RECOVERY_SEED_IDS.MEMBER_EXPIRED_ID,
    memberName: 'Spoofed Client Name',
    phone: '9999999999',
    email: 'spoof@example.com',
    channel: 'whatsapp',
    templateTier: '30_days',
    message: 'Hi Ravi, we would love to welcome you back to GymSmart!',
    subject: '',
    ...overrides,
  };
}

describe('ManagerCommChurnRecovery — Unit & Orchestrator Tests', () => {
  it('preserves minor-unit lifetimeValue without 100x scaling and maps honest unknown reason', () => {
    const wire = toChurnedMemberWire(
      {
        member_id: CHURN_RECOVERY_SEED_IDS.MEMBER_EXPIRED_ID,
        name: 'Ravi Shankar',
        phone: '9876543222',
        email: 'ravi@example.com',
        plan: 'Monthly Premium',
        exit_date: '2026-12-01',
        recovered: false,
        last_contacted_at: null,
        lifetime_value_minor: 300000,
        currency: 'inr',
      },
      '2026-12-28',
    );
    expect(wire.lifetimeValue).toBe(300000);
    expect(wire.lifetimeValueMinor).toBe(300000);
    expect(wire.currency).toBe('INR');
    expect(wire.daysSinceExit).toBe(27);
    expect(wire.reason).toBe('unknown');
  });

  it('computes KPIs strictly from authoritative rows and handles empty dataset safely', () => {
    expect(toChurnKpiWire([], '2026-12-28')).toEqual({
      totalChurned: 0,
      churnedThisMonth: 0,
      recoveryRate: 0,
      avgDaysSinceExit: 0,
    });
    const kpi = toChurnKpiWire(
      [
        { member_id: '1', name: 'A', phone: '9000000001', email: '', plan: 'P', exit_date: '2026-12-18', recovered: true, last_contacted_at: null, lifetime_value_minor: 100000, currency: 'INR' },
        { member_id: '2', name: 'B', phone: '9000000002', email: '', plan: 'P', exit_date: '2026-11-28', recovered: false, last_contacted_at: null, lifetime_value_minor: 50000, currency: 'INR' },
      ],
      '2026-12-28',
    );
    expect(kpi).toEqual({ totalChurned: 2, churnedThisMonth: 1, recoveryRate: 50, avgDaysSinceExit: 20 });
  });

  it('masks raw phone and email PII in RAG markdown output', () => {
    const rag = mapChurnedMembersToRag([
      toChurnedMemberWire(
        { member_id: '1', name: 'Ravi', phone: '9876543222', email: 'ravi.sharma@gmail.com', plan: 'Gold', exit_date: '2026-12-20', recovered: false, last_contacted_at: null, lifetime_value_minor: 500000, currency: 'INR' },
        '2026-12-28',
      ),
    ]);
    expect(rag).not.toContain('9876543222');
    expect(rag).not.toContain('ravi.sharma@gmail.com');
    expect(rag).toContain('***22');
    expect(rag).toContain('r***@gmail.com');
    expect(mapChurnKpisToRag({ totalChurned: 1, churnedThisMonth: 1, recoveryRate: 0, avgDaysSinceExit: 8 })).toContain('Total Churned: 1');
  });

  it('rejects non-UUID memberId and short email subject before entering DB transaction', async () => {
    const deps = buildDeps();
    const { orchestrator } = createChurnRecoveryTestHarness(deps);

    await expect(
      orchestrator.sendWinBackMessage(ACTOR, buildValidDto({ memberId: 'EX001' }), CHURN_RECOVERY_SEED_IDS.IDEMPOTENCY_KEY),
    ).rejects.toBeInstanceOf(ChurnRecoveryInvalidMemberIdException);

    await expect(
      orchestrator.sendWinBackMessage(ACTOR, buildValidDto({ channel: 'email', subject: 'Hi' }), CHURN_RECOVERY_SEED_IDS.IDEMPOTENCY_KEY),
    ).rejects.toBeInstanceOf(ChurnRecoverySubjectRequiredException);

    expect(deps.unitOfWork.execute).not.toHaveBeenCalled();
  });

  it('returns 404 when member does not exist in caller branch and 409 when email contact is missing', async () => {
    const deps = buildDeps();
    deps.readRepo.findMemberForWinBack.mockResolvedValueOnce(null);
    const { orchestrator } = createChurnRecoveryTestHarness(deps);

    await expect(
      orchestrator.sendWinBackMessage(ACTOR, buildValidDto(), CHURN_RECOVERY_SEED_IDS.IDEMPOTENCY_KEY),
    ).rejects.toBeInstanceOf(ChurnRecoveryMemberNotFoundException);

    deps.readRepo.findMemberForWinBack.mockResolvedValueOnce({
      id: CHURN_RECOVERY_SEED_IDS.MEMBER_NO_EMAIL_ID,
      full_name: 'No Email Member',
      phone: '9876543200',
      email: null,
      status: 'EXPIRED',
    });
    await expect(
      orchestrator.sendWinBackMessage(
        ACTOR,
        buildValidDto({ memberId: CHURN_RECOVERY_SEED_IDS.MEMBER_NO_EMAIL_ID, channel: 'email', subject: 'We miss you!' }),
        CHURN_RECOVERY_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toBeInstanceOf(ChurnRecoveryContactMissingException);
  });

  it('queues honest SCHEDULED outreach using DB member name, redacts PII in outbox/audit, and invalidates cache after commit', async () => {
    const deps = buildDeps();
    const now = new Date('2026-12-28T08:00:00.000Z');
    deps.readRepo.findMemberForWinBack.mockResolvedValueOnce({
      id: CHURN_RECOVERY_SEED_IDS.MEMBER_EXPIRED_ID,
      full_name: 'Verified DB Ravi',
      phone: '9876543222',
      email: 'ravi@example.com',
      status: 'EXPIRED',
    });
    deps.readRepo.findOutreachById.mockResolvedValueOnce({
      id: CHURN_RECOVERY_SEED_IDS.OUTREACH_ID,
      gymId: CHURN_RECOVERY_SEED_IDS.GYM_ID,
      branchId: CHURN_RECOVERY_SEED_IDS.BRANCH_ID,
      memberId: CHURN_RECOVERY_SEED_IDS.MEMBER_EXPIRED_ID,
      memberName: 'Verified DB Ravi',
      channel: WinBackChannel.WHATSAPP,
      templateTier: WinBackTemplateTier.THIRTY_DAYS,
      subject: null,
      message: 'Hi Ravi, we would love to welcome you back to GymSmart!',
      status: WinBackOutreachStatus.SCHEDULED,
      sentById: CHURN_RECOVERY_SEED_IDS.ACTOR_ID,
      sentByName: 'Manager',
      recipientCount: 1,
      sentCount: 0,
      deliveredCount: 0,
      failedCount: 0,
      sentAt: now,
      scheduledAt: now,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    } as WinBackOutreachEntity);

    const { orchestrator } = createChurnRecoveryTestHarness(deps);
    const result = await orchestrator.sendWinBackMessage(
      ACTOR,
      buildValidDto(),
      CHURN_RECOVERY_SEED_IDS.IDEMPOTENCY_KEY,
    );

    expect(result.statusCode).toBe(HttpStatus.CREATED);
    expect(result.body.data.title).toBe('Win-Back: Verified DB Ravi');
    expect(result.body.data.status).toBe('scheduled');
    expect(result.body.data.sentCount).toBe(0);
    expect(result.body.data.deliveredCount).toBe(0);

    const auditCall = deps.writeRepo.recordEventAndAudit.mock.calls[0]?.[1];
    expect(auditCall?.eventName).toBe(MANAGER_COMM_CHURN_RECOVERY_EVENTS.WIN_BACK_REQUESTED);
    expect(JSON.stringify(auditCall?.eventPayload)).not.toContain('9876543222');
    expect(JSON.stringify(auditCall?.eventPayload)).not.toContain('spoof@example.com');
    expect(deps.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('escapes ILIKE wildcards with ESCAPE clause and enforces statement_timeout/release on read runner', async () => {
    const query = jest.fn(async (sql: string, _params?: unknown[]) => (sql.includes('COUNT(*)') ? [{ total: 0 }] : []));
    const runner = { connect: jest.fn(async () => undefined), query, release: jest.fn(async () => undefined) };
    const repo = new ManagerCommChurnRecoveryReadRepository({
      getCurrentTenantDataSource: jest.fn(async () => ({ createQueryRunner: () => runner })),
    } as never);

    const res = await repo.findChurnedMembers({
      gymId: CHURN_RECOVERY_SEED_IDS.GYM_ID,
      branchId: CHURN_RECOVERY_SEED_IDS.BRANCH_ID,
      search: '100%_a\\b',
      page: 1,
      limit: 10,
    });
    expect(res).toEqual({ rows: [], total: 0 });
    expect(query.mock.calls[0]?.[0]).toContain('SET statement_timeout =');
    const countCall = query.mock.calls[1];
    expect(countCall?.[0]).toContain(`ESCAPE '\\'`);
    expect(countCall?.[1]?.[2]).toBe('%100\\%\\_a\\\\b%');
    expect(query.mock.calls[2]?.[0]).toBe('RESET statement_timeout');
    expect(runner.release).toHaveBeenCalledTimes(1);
  });
});
