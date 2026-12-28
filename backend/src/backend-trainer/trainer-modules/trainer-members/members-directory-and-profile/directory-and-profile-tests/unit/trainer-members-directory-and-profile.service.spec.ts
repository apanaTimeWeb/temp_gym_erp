// RESPONSIBILITY: Unit regression tests verifying trainer roster authorization, plan assignment, notes, broadcast outbox, and idempotency (Rule 101).
// FLOW: Standalone harness -> QueryService / Orchestrator / Controllers -> asserted SQL, events, and envelopes.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { TRAINER_MEMBERS_EVENTS } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-constants/trainer-members-directory-and-profile.constants';
import { TrainerMembersCommandController } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-controllers/trainer-members-directory-and-profile-command.controller';
import { TrainerMembersQueryController } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-controllers/trainer-members-directory-and-profile-query.controller';
import {
  TrainerMembersMemberNotFoundException,
  TrainerMembersPlanNotFoundException,
  TrainerMembersUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-exceptions/trainer-members-directory-and-profile.exceptions';
import { TrainerMembersOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-services/trainer-members-directory-and-profile-orchestrator.service';
import { TrainerMembersQueryService } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-services/trainer-members-directory-and-profile-query.service';
import { createTrainerMembersTestHarness } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-tests/harness/members-directory-and-profile.harness';
import {
  HARNESS_MEM_BRANCH_ID,
  HARNESS_MEM_DIET_ID,
  HARNESS_MEM_GYM_ID,
  HARNESS_MEM_MEMBER_ID,
  HARNESS_MEM_STAFF_ID,
  HARNESS_MEM_USER_ID,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-tests/harness/members-directory-and-profile.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyExecutionInput, IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import type { Response } from 'express';

const TEST_REQUEST_ID = '550e8400-e29b-41d4-a716-4466554400cc';
const TEST_IDEM_KEY = '550e8400-e29b-41d4-a716-4466554400dd';
const TEST_ACTOR: AuthenticatedActor = {
  userId: HARNESS_MEM_USER_ID,
  role: UserRole.TRAINER,
  deviceSessionId: '44444444-4444-4444-8444-444444444444',
  permVersion: 1,
};

const STAFF_ROW = { id: HARNESS_MEM_STAFF_ID, full_name: 'Coach Mike', primary_branch_id: HARNESS_MEM_BRANCH_ID };
const MEMBER_ROW = {
  id: HARNESS_MEM_MEMBER_ID, member_code: 'MEM-001', full_name: 'Rohan Sharma', email: 'rohan@example.com',
  phone: '+919876543210', gender: 'MALE', address: 'MG Road', branch_name: 'Main Branch', plan_id: 'plan-1',
  plan_name: 'Gold', plan_tier: 'GOLD', duration_days: 365, status: 'ACTIVE', joined_date: '2026-01-15',
  expiry_date: '2027-01-15', photo_url: null, created_at: '2026-01-15T06:00:00.000Z', emergency_contact_name: null,
  emergency_contact_phone: null, blood_group: 'O+', medical_history: null, pt_trainer_staff_id: HARNESS_MEM_STAFF_ID,
  pt_trainer_name: 'Coach Mike', pt_package_name: 'PT 12', pt_total_sessions: 12, pt_completed_sessions: 4,
  pt_remaining_sessions: 8, pt_start_date: '2026-01-15', pt_end_date: '2026-04-15', assigned_diet_id: null,
  assigned_diet_title: null, assigned_diet_goal: null, assigned_diet_calories: null, assigned_diet_protein: null,
  assigned_diet_carbs: null, assigned_diet_fats: null, assigned_diet_desc: null, assigned_diet_plan_json: null,
  assigned_workout_id: null, assigned_workout_title: null, assigned_workout_level: null, assigned_workout_duration: null,
  assigned_workout_goal: null, assigned_workout_days: null, assigned_workout_plan_json: null, is_blacklisted: false,
  blacklist_reason: null,
};

interface HarnessCtx {
  queryService: TrainerMembersQueryService;
  orchestrator: TrainerMembersOrchestratorService;
  queryController: TrainerMembersQueryController;
  commandController: TrainerMembersCommandController;
  readQueryMock: jest.Mock;
  txQueryMock: jest.Mock;
  insertMock: jest.Mock;
}

async function buildHarness(replayed = false): Promise<HarnessCtx> {
  const readQueryMock = jest.fn();
  const txQueryMock = jest.fn();
  const insertMock = jest.fn().mockResolvedValue(undefined);
  const txManager = { query: txQueryMock, getRepository: jest.fn(() => ({ insert: insertMock })) };
  const idempotencyMock = jest.fn(
    async <T extends Record<string, unknown>>(_in: IdempotencyExecutionInput, action: () => Promise<{ statusCode: number; body: T }>): Promise<IdempotencyResult<T>> => {
      const result = await action();
      return { replayed, statusCode: result.statusCode, body: result.body };
    },
  );
  const moduleRef = await createTrainerMembersTestHarness({
    tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({ manager: { query: readQueryMock } }) },
    tenantContext: {
      getGymId: jest.fn(() => HARNESS_MEM_GYM_ID),
      getTenantScope: jest.fn(() => ({ gymId: HARNESS_MEM_GYM_ID, branchId: HARNESS_MEM_BRANCH_ID })),
      getRequestId: jest.fn(() => TEST_REQUEST_ID),
    },
    unitOfWork: {
      execute: (async <T>(_ds: unknown, work: (session: { manager: unknown; onAfterCommit: () => void }) => Promise<T>): Promise<T> =>
        work({ manager: txManager, onAfterCommit: jest.fn() })) as never,
    },
    idempotency: { executeOnce: idempotencyMock as never },
  });
  return {
    queryService: moduleRef.get(TrainerMembersQueryService),
    orchestrator: moduleRef.get(TrainerMembersOrchestratorService),
    queryController: moduleRef.get(TrainerMembersQueryController),
    commandController: moduleRef.get(TrainerMembersCommandController),
    readQueryMock, txQueryMock, insertMock,
  };
}

describe('TrainerMembersDirectoryAndProfile — Service & Orchestrator', () => {
  it('lists assigned members with canonical PaginationMeta and never selects aadhaar_encrypted', async () => {
    const ctx = await buildHarness();
    ctx.readQueryMock.mockResolvedValueOnce([STAFF_ROW]).mockResolvedValueOnce([{ total: 1 }]).mockResolvedValueOnce([MEMBER_ROW]);
    const res = await ctx.queryService.listMembers(HARNESS_MEM_USER_ID, {
      page: 1, limit: 50, status: 'ACTIVE', progressStatus: 'All', sortBy: 'name', sortDirection: 'asc', format: 'json',
    });
    expect(res.meta).toEqual({ total: 1, page: 1, limit: 50, totalPages: 1, hasNextPage: false, hasPrevPage: false });
    expect(res.data.members[0]?.name).toBe('Rohan Sharma');
    expect(ctx.readQueryMock.mock.calls[2]?.[0]).not.toContain('aadhaar_encrypted');
  });

  it('throws 404 when fetching progress for an unassigned member', async () => {
    const ctx = await buildHarness();
    ctx.readQueryMock.mockResolvedValueOnce([STAFF_ROW]).mockResolvedValueOnce([]);
    await expect(ctx.queryService.getMemberProgress(HARNESS_MEM_USER_ID, HARNESS_MEM_MEMBER_ID)).rejects.toThrow(TrainerMembersMemberNotFoundException);
  });

  it('rejects assigning a nonexistent diet plan with 404', async () => {
    const ctx = await buildHarness();
    ctx.readQueryMock.mockResolvedValueOnce([STAFF_ROW]).mockResolvedValueOnce([MEMBER_ROW]).mockResolvedValueOnce([]);
    await expect(
      ctx.orchestrator.updateMember(TEST_ACTOR, HARNESS_MEM_MEMBER_ID, { assignedDietId: HARNESS_MEM_DIET_ID }, TEST_IDEM_KEY),
    ).rejects.toThrow(TrainerMembersPlanNotFoundException);
    expect(ctx.txQueryMock).not.toHaveBeenCalled();
  });

  it('adds sanitized note, emits redacted outbox/audit, and sets X-Cache: IDEMPOTENCY_HIT on replay', async () => {
    const ctx = await buildHarness(true);
    ctx.readQueryMock
      .mockResolvedValueOnce([STAFF_ROW])
      .mockResolvedValueOnce([MEMBER_ROW])
      .mockResolvedValueOnce([STAFF_ROW])
      .mockResolvedValueOnce([MEMBER_ROW])
      .mockResolvedValueOnce([{ id: 'note-1', note_text: 'Great squat depth', created_at: '2026-12-28T09:00:00.000Z' }]);
    ctx.txQueryMock.mockResolvedValueOnce([{ id: 'note-1' }]);
    const resStub = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const envelope = await ctx.commandController.addMemberNote(
      TEST_ACTOR, HARNESS_MEM_MEMBER_ID, { text: '<b>Great squat depth</b>' }, TEST_IDEM_KEY, undefined, resStub,
    );
    expect(envelope.data.trainerNotes?.[0]?.text).toBe('Great squat depth');
    expect(resStub.status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(resStub.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    expect((ctx.insertMock.mock.calls[0]?.[0] as Record<string, unknown>)['eventName']).toBe(TRAINER_MEMBERS_EVENTS.NOTE_CREATED);
    expect(JSON.stringify(ctx.insertMock.mock.calls[1]?.[0])).not.toContain('Great squat depth');
  });

  it('queues broadcast event and omits raw message content from audit_logs', async () => {
    const ctx = await buildHarness();
    ctx.readQueryMock.mockResolvedValueOnce([STAFF_ROW]).mockResolvedValueOnce([{ totalCount: 3 }]);
    const res = await ctx.orchestrator.sendBroadcast(
      TEST_ACTOR, { subject: 'Holiday', message: 'Gym opens late tomorrow.', audience: 'ALL', channel: 'WHATSAPP' }, TEST_IDEM_KEY,
    );
    expect(res.body.data).toMatchObject({ recipientCount: 3, audience: 'ALL', channel: 'WHATSAPP' });
    expect((ctx.insertMock.mock.calls[0]?.[0] as Record<string, unknown>)['eventName']).toBe(TRAINER_MEMBERS_EVENTS.BROADCAST_REQUESTED);
    expect(JSON.stringify(ctx.insertMock.mock.calls[1]?.[0])).not.toContain('Gym opens late tomorrow.');
  });

  it('rejects missing actor with 401 TrainerMembersUnauthenticatedException', async () => {
    const ctx = await buildHarness();
    await expect(ctx.queryController.getStats(undefined, { format: 'json' })).rejects.toThrow(TrainerMembersUnauthenticatedException);
  });
});
