// RESPONSIBILITY: Unit regression tests verifying selector scoping, note update/soft-delete, redacted audit/outbox, and idempotency replay (Rule 101).
// FLOW: Standalone harness -> QueryService / Orchestrator / Controllers -> asserted SQL and envelopes.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { TRAINER_NOTES_EVENTS } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-constants/trainer-members-trainer-notes.constants';
import { TrainerNotesCommandController } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-controllers/trainer-members-trainer-notes-command.controller';
import { TrainerNotesQueryController } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-controllers/trainer-members-trainer-notes-query.controller';
import {
  TrainerNotesInvalidException,
  TrainerNotesNoteNotFoundException,
  TrainerNotesUnauthenticatedException,
} from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-exceptions/trainer-members-trainer-notes.exceptions';
import { TrainerNotesOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-services/trainer-members-trainer-notes-orchestrator.service';
import { TrainerNotesQueryService } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-services/trainer-members-trainer-notes-query.service';
import { createTrainerNotesTestHarness } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-tests/harness/members-trainer-notes.harness';
import {
  HARNESS_NOTE_BRANCH_ID,
  HARNESS_NOTE_GYM_ID,
  HARNESS_NOTE_ID,
  HARNESS_NOTE_MEMBER_ID,
  HARNESS_NOTE_STAFF_ID,
  HARNESS_NOTE_USER_ID,
} from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-tests/harness/members-trainer-notes.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyExecutionInput, IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import type { Response } from 'express';

const TEST_REQ_ID = '550e8400-e29b-41d4-a716-4466554400ee';
const TEST_IDEM_KEY = '550e8400-e29b-41d4-a716-4466554400ff';
const TEST_ACTOR: AuthenticatedActor = {
  userId: HARNESS_NOTE_USER_ID,
  role: UserRole.TRAINER,
  deviceSessionId: '44444444-4444-4444-8444-444444444444',
  permVersion: 1,
};

interface HarnessCtx {
  queryService: TrainerNotesQueryService;
  orchestrator: TrainerNotesOrchestratorService;
  queryController: TrainerNotesQueryController;
  commandController: TrainerNotesCommandController;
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
  const moduleRef = await createTrainerNotesTestHarness({
    tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({ manager: { query: readQueryMock } }) },
    tenantContext: {
      getGymId: jest.fn(() => HARNESS_NOTE_GYM_ID),
      getTenantScope: jest.fn(() => ({ gymId: HARNESS_NOTE_GYM_ID, branchId: HARNESS_NOTE_BRANCH_ID })),
      getRequestId: jest.fn(() => TEST_REQ_ID),
    },
    unitOfWork: {
      execute: (async <T>(_ds: unknown, work: (session: { manager: unknown; onAfterCommit: () => void }) => Promise<T>): Promise<T> =>
        work({ manager: txManager, onAfterCommit: jest.fn() })) as never,
    },
    idempotency: { executeOnce: idempotencyMock as never },
  });
  return {
    queryService: moduleRef.get(TrainerNotesQueryService),
    orchestrator: moduleRef.get(TrainerNotesOrchestratorService),
    queryController: moduleRef.get(TrainerNotesQueryController),
    commandController: moduleRef.get(TrainerNotesCommandController),
    readQueryMock, txQueryMock, insertMock,
  };
}

describe('TrainerMembersTrainerNotes — Service & Orchestrator', () => {
  it('lists assigned member selector options strictly scoped to trainer', async () => {
    const ctx = await buildHarness();
    ctx.readQueryMock
      .mockResolvedValueOnce([{ id: HARNESS_NOTE_STAFF_ID }])
      .mockResolvedValueOnce([{ id: HARNESS_NOTE_MEMBER_ID, full_name: 'Rohan Sharma', status: 'ACTIVE' }]);
    const res = await ctx.queryService.listMemberOptions(HARNESS_NOTE_USER_ID);
    expect(res).toEqual({ members: [{ id: HARNESS_NOTE_MEMBER_ID, name: 'Rohan Sharma', status: 'ACTIVE' }] });
  });

  it('updates sanitized note, writes redacted audit/outbox, and sets IDEMPOTENCY_HIT header', async () => {
    const ctx = await buildHarness(true);
    ctx.readQueryMock
      .mockResolvedValueOnce([{ id: HARNESS_NOTE_STAFF_ID }])
      .mockResolvedValueOnce([{ id: HARNESS_NOTE_MEMBER_ID, full_name: 'Rohan Sharma' }])
      .mockResolvedValueOnce([{ id: HARNESS_NOTE_ID, note_text: 'Updated posture cue', created_at: '2026-12-28T09:00:00.000Z' }]);
    ctx.txQueryMock.mockResolvedValueOnce([{ id: HARNESS_NOTE_ID }]);
    const resStub = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const envelope = await ctx.commandController.updateNote(
      TEST_ACTOR, HARNESS_NOTE_MEMBER_ID, HARNESS_NOTE_ID, { text: '<i>Updated posture cue</i>' }, TEST_IDEM_KEY, undefined, resStub,
    );
    expect(envelope.data.trainerNotes[0]?.text).toBe('Updated posture cue');
    expect(resStub.status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(resStub.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    expect((ctx.insertMock.mock.calls[0]?.[0] as Record<string, unknown>)['eventName']).toBe(TRAINER_NOTES_EVENTS.UPDATED);
    expect(JSON.stringify(ctx.insertMock.mock.calls[1]?.[0])).not.toContain('Updated posture cue');
  });

  it('soft-deletes note (never hard DELETE) and throws 404 when missing/unowned', async () => {
    const ctx = await buildHarness();
    ctx.readQueryMock
      .mockResolvedValueOnce([{ id: HARNESS_NOTE_STAFF_ID }])
      .mockResolvedValueOnce([{ id: HARNESS_NOTE_MEMBER_ID, full_name: 'Rohan Sharma' }])
      .mockResolvedValueOnce([]);
    ctx.txQueryMock.mockResolvedValueOnce([{ id: HARNESS_NOTE_ID }]);
    const resStub = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const env = await ctx.commandController.deleteNote(TEST_ACTOR, HARNESS_NOTE_MEMBER_ID, HARNESS_NOTE_ID, TEST_IDEM_KEY, undefined, resStub);
    expect(env.data.trainerNotes).toEqual([]);
    expect(ctx.txQueryMock.mock.calls[0]?.[0]).toContain('deleted_at');
    expect(ctx.txQueryMock.mock.calls[0]?.[0]).not.toContain('DELETE FROM');

    ctx.readQueryMock.mockResolvedValueOnce([{ id: HARNESS_NOTE_STAFF_ID }]).mockResolvedValueOnce([{ id: HARNESS_NOTE_MEMBER_ID, full_name: 'Rohan Sharma' }]);
    ctx.txQueryMock.mockResolvedValueOnce([]);
    await expect(ctx.orchestrator.deleteNote(TEST_ACTOR, HARNESS_NOTE_MEMBER_ID, HARNESS_NOTE_ID, TEST_IDEM_KEY)).rejects.toThrow(TrainerNotesNoteNotFoundException);
  });

  it('rejects blank XSS-stripped note text with 400 and missing actor with 401', async () => {
    const ctx = await buildHarness();
    await expect(ctx.orchestrator.updateNote(TEST_ACTOR, HARNESS_NOTE_MEMBER_ID, HARNESS_NOTE_ID, { text: '<b></b>' }, TEST_IDEM_KEY)).rejects.toThrow(TrainerNotesInvalidException);
    await expect(ctx.queryController.listMemberOptions(undefined, { format: 'json' })).rejects.toThrow(TrainerNotesUnauthenticatedException);
  });
});
