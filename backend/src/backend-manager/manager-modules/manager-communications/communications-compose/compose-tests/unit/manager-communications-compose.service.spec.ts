// RESPONSIBILITY: Unit tests verifying segment validation, minor-unit parity, RAG PII masking, authoritative recipient counting, honest SCHEDULED status, and outbox redaction.
// FLOW: Jest -> communications-compose harness -> zero live PG/Redis required.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { MANAGER_COMM_COMPOSE_EVENTS } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose-events.constants';
import { addDaysToCivilDate } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-domain/manager-communications-compose.domain';
import {
  ComposeInvalidSegmentException,
  ComposeSubjectRequiredException,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-exceptions/manager-communications-compose.exceptions';
import { mapSegmentRecipientsToRag } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-mappers/manager-communications-compose-rag.mapper';
import { toCommRecipientWire } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-mappers/manager-communications-compose.mapper';
import {
  ManagerCampaignChannel,
  ManagerCampaignSegment,
  ManagerCampaignStatus,
  type ManagerCampaignEntity,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-campaign.entity';
import { ManagerCommComposeReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-communications-compose-read.repository';
import { COMPOSE_SEED_IDS } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-tests/fixtures/manager-communications-compose-mock-scenarios';
import {
  createComposeTestHarness,
  type ComposeHarnessDeps,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-tests/harness/communications-compose.harness';

import type { SegmentRecipientsQueryDto } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-dto/manager-communications-compose-query.dto';
import type { SendCampaignDto } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-dto/manager-communications-compose-write.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: COMPOSE_SEED_IDS.ACTOR_ID,
  role: UserRole.MANAGER,
  deviceSessionId: COMPOSE_SEED_IDS.DEVICE_SESSION_ID,
  permVersion: 1,
};

function buildDeps(): ComposeHarnessDeps {
  return {
    tenantContext: {
      getGymId: jest.fn(() => COMPOSE_SEED_IDS.GYM_ID),
      getBranchId: jest.fn(() => COMPOSE_SEED_IDS.BRANCH_ID),
      getRequestId: jest.fn(() => COMPOSE_SEED_IDS.REQUEST_ID),
    },
    tenantDbManager: {
      getCurrentTenantDataSource: jest.fn(async () => ({ manager: {} } as never)),
    },
    unitOfWork: {
      execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown; onAfterCommit: (hook: () => Promise<void> | void) => void }) => Promise<unknown>) =>
        work({ manager: {}, onAfterCommit: () => undefined }),
      ),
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
      findSegmentRecipients: jest.fn(async () => ({ rows: [], total: 0 })),
      countSegmentRecipients: jest.fn(async () => 4),
      findCampaignById: jest.fn(),
      findTenantTimezone: jest.fn(async () => 'Asia/Kolkata'),
    },
    writeRepo: {
      insertCampaign: jest.fn(async () => COMPOSE_SEED_IDS.CAMPAIGN_ID),
      recordEventAndAudit: jest.fn(async () => undefined),
    },
  } as unknown as ComposeHarnessDeps;
}

describe('ManagerCommCompose — Unit & Orchestrator Tests', () => {
  it('preserves minor-unit pendingAmount without 100x scaling and adds civil days safely', () => {
    const wire = toCommRecipientWire({
      member_id: COMPOSE_SEED_IDS.MEMBER_ID,
      name: 'Kavita Jain',
      phone: '9876543225',
      email: 'kavita@example.com',
      status: 'ACTIVE',
      expiry_date: '2026-12-31',
      pending_amount_minor: 300000,
      currency: 'inr',
    });
    expect(wire.pendingAmount).toBe(300000);
    expect(wire.pendingAmountMinor).toBe(300000);
    expect(wire.currency).toBe('INR');
    expect(addDaysToCivilDate('2026-12-28', 7)).toBe('2027-01-04');
  });

  it('masks raw phone and email PII in RAG markdown output', () => {
    const rag = mapSegmentRecipientsToRag([
      toCommRecipientWire({
        member_id: COMPOSE_SEED_IDS.MEMBER_ID,
        name: 'Kavita',
        phone: '9876543225',
        email: 'kavita.jain@gmail.com',
        status: 'ACTIVE',
        expiry_date: '2026-12-31',
        pending_amount_minor: 150000,
        currency: 'INR',
      }),
    ]);
    expect(rag).not.toContain('9876543225');
    expect(rag).not.toContain('kavita.jain@gmail.com');
    expect(rag).toContain('***25');
    expect(rag).toContain('k***@gmail.com');
  });

  it('rejects unsupported audience segments with 400', async () => {
    const deps = buildDeps();
    const { queryService } = createComposeTestHarness(deps);
    await expect(
      queryService.findSegmentRecipients('hacked_segment', { page: 1, limit: 100 } as SegmentRecipientsQueryDto),
    ).rejects.toBeInstanceOf(ComposeInvalidSegmentException);
    expect(deps.readRepo.findSegmentRecipients).not.toHaveBeenCalled();
  });

  it('requires subject for email campaigns before entering DB transaction', async () => {
    const deps = buildDeps();
    const { orchestrator } = createComposeTestHarness(deps);
    const dto: SendCampaignDto = {
      title: 'Email Test',
      channel: 'email',
      segment: 'all_active',
      message: 'Hello everyone!',
      subject: '   ',
      recipientCount: 10,
      segmentLabel: 'All Active Members',
    };
    await expect(
      orchestrator.sendCampaign(ACTOR, dto, COMPOSE_SEED_IDS.IDEMPOTENCY_KEY),
    ).rejects.toBeInstanceOf(ComposeSubjectRequiredException);
    expect(deps.unitOfWork.execute).not.toHaveBeenCalled();
  });

  it('recomputes authoritative recipientCount from DB for non-custom segments and redacts message text from outbox/audit', async () => {
    const deps = buildDeps();
    const now = new Date('2026-12-26T09:00:00.000Z');
    deps.readRepo.countSegmentRecipients.mockResolvedValueOnce(17);
    deps.readRepo.findCampaignById.mockResolvedValueOnce({
      id: COMPOSE_SEED_IDS.CAMPAIGN_ID,
      gymId: COMPOSE_SEED_IDS.GYM_ID,
      branchId: COMPOSE_SEED_IDS.BRANCH_ID,
      title: 'Renewal Alert',
      channel: ManagerCampaignChannel.WHATSAPP,
      segment: ManagerCampaignSegment.EXPIRING_7_DAYS,
      segmentLabel: 'Expiring in 7 Days',
      subject: null,
      message: 'Private body text should not hit outbox payload.',
      status: ManagerCampaignStatus.SCHEDULED,
      recipientCount: 17,
      sentCount: 0,
      deliveredCount: 0,
      failedCount: 0,
      sentById: COMPOSE_SEED_IDS.ACTOR_ID,
      sentByName: 'Manager',
      sentAt: now,
      scheduledAt: now,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    } as ManagerCampaignEntity);

    const { orchestrator } = createComposeTestHarness(deps);
    const result = await orchestrator.sendCampaign(
      ACTOR,
      {
        title: 'Renewal Alert',
        channel: 'whatsapp',
        segment: 'expiring_7_days',
        message: 'Private body text should not hit outbox payload.',
        recipientCount: 999,
        segmentLabel: 'Expiring in 7 Days',
      },
      COMPOSE_SEED_IDS.IDEMPOTENCY_KEY,
    );

    expect(result.statusCode).toBe(HttpStatus.CREATED);
    expect(result.body.data.recipientCount).toBe(17);
    expect(result.body.data.status).toBe('scheduled');
    expect(result.body.data.sentCount).toBe(0);
    expect(result.body.data.deliveredCount).toBe(0);

    const insertArg = deps.writeRepo.insertCampaign.mock.calls[0]?.[1];
    expect(insertArg?.recipientCount).toBe(17);

    const outboxArg = deps.writeRepo.recordEventAndAudit.mock.calls[0]?.[1];
    expect(outboxArg?.eventName).toBe(MANAGER_COMM_COMPOSE_EVENTS.CAMPAIGN_QUEUED);
    expect(JSON.stringify(outboxArg?.eventPayload)).not.toContain('Private body text');
  });

  it('enforces statement_timeout and runner release on non-transactional segment reads', async () => {
    const query = jest.fn(async (sql: string, _params?: unknown[]) => (sql.includes('COUNT(*)') ? [{ total: 0 }] : []));
    const runner = { connect: jest.fn(async () => undefined), query, release: jest.fn(async () => undefined) };
    const repo = new ManagerCommComposeReadRepository({
      getCurrentTenantDataSource: jest.fn(async () => ({ createQueryRunner: () => runner })),
    } as never);

    const res = await repo.findSegmentRecipients({
      gymId: COMPOSE_SEED_IDS.GYM_ID,
      branchId: COMPOSE_SEED_IDS.BRANCH_ID,
      segment: 'all_active',
      todayDate: '2026-12-28',
      page: 1,
      limit: 50,
    });
    expect(res).toEqual({ rows: [], total: 0 });
    expect(query.mock.calls[0]?.[0]).toContain('SET statement_timeout =');
    expect(query.mock.calls[2]?.[0]).toBe('RESET statement_timeout');
    expect(runner.release).toHaveBeenCalledTimes(1);
  });
});
