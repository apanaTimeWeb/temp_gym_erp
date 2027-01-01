import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { TRAINER_MEMBERS_TRAINER_NOTES_API } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/config/trainer_members_trainer_notes.url_config';
import type { TrainerMembersTrainerNotesNote } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/types/TrainerMembersMembersTrainerNotesAuxiliaryTypes';

interface IdempotentMockEntry {
  fingerprint: string;
  statusCode: number;
  body: unknown;
}

/** Canonical mock transport envelope; keep feature DTO shape and verified status codes. */
const trainerMockJson = (body: unknown, init?: Parameters<typeof HttpResponse.json>[1]) => {
  if (!body || typeof body !== 'object' || !('success' in body)) return HttpResponse.json(body as Parameters<typeof HttpResponse.json>[0], init);
  const response = body as Record<string, unknown>;
  const success = response.success === true;
  const statusCode = init?.status ?? StatusCodes.BAD_REQUEST;
  return HttpResponse.json(
    {
      ...response,
      requestId: typeof response.requestId === 'string' ? response.requestId : crypto.randomUUID(),
      ...(!success
        ? {
            data: null,
            error: typeof response.error === 'string' ? response.error : `MOCK_HTTP_${statusCode}`,
            errorCode: typeof response.errorCode === 'string' ? response.errorCode : `MOCK_HTTP_${statusCode}`,
            statusCode,
          }
        : {}),
    },
    { ...init, status: success ? init?.status : statusCode },
  );
};

interface MockMemberRecord {
  id: string;
  name: string;
  status: string;
  fitnessGoal: string;
}

const DEFAULT_MEMBERS: MockMemberRecord[] = [
  { id: 'MEM-001', name: 'Rahul Sharma', status: 'ACTIVE', fitnessGoal: 'Weight Loss' },
  { id: 'MEM-002', name: 'Priya Patel', status: 'ACTIVE', fitnessGoal: 'Muscle Gain' },
];

const entries = new Map<string, TrainerMembersTrainerNotesNote[]>([
  ['MEM-001', []],
  ['MEM-002', []],
]);
const idempotentResponses = new Map<string, IdempotentMockEntry>();

function validationFailure(message: string) {
  return trainerMockJson(
    {
      success: false,
      message,
      error: 'VALIDATION_ERROR',
      errorCode: 'VALIDATION.DTO.FAILED',
      validationErrors: [{ field: 'text', message }],
    },
    { status: StatusCodes.BAD_REQUEST },
  );
}

function replayOrConflict(scopedKey: string | null, fingerprint: string) {
  if (!scopedKey) return null;
  const existing = idempotentResponses.get(scopedKey);
  if (!existing) return null;
  if (existing.fingerprint !== fingerprint) {
    return trainerMockJson(
      {
        success: false,
        message: 'Idempotency key already used with a different request payload.',
        error: 'CONFLICT',
        errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
      },
      { status: StatusCodes.CONFLICT },
    );
  }
  return trainerMockJson(existing.body, {
    status: existing.statusCode,
    headers: { 'X-Cache': 'IDEMPOTENCY_HIT' },
  });
}

export const trainerNotesMockHandlers = [
  http.get(`*${TRAINER_MEMBERS_TRAINER_NOTES_API.MEMBERS_SELECTOR}`, () => {
    return trainerMockJson({
      success: true,
      message: 'Member options fetched',
      data: { members: DEFAULT_MEMBERS },
    });
  }),

  http.get('*/api/v1/trainer/trainer_members/:id', ({ params }) => {
    const memberId = String(params.id);
    if (!entries.has(memberId)) {
      return trainerMockJson(
        { success: false, message: 'Member not found', error: 'NOT_FOUND', errorCode: 'TRAINER_NOTES.MEMBER.NOT_FOUND' },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    const meta = DEFAULT_MEMBERS.find((candidate) => candidate.id === memberId);
    return trainerMockJson({
      success: true,
      message: 'Member fetched',
      data: { id: memberId, name: meta?.name ?? 'Member', trainerNotes: entries.get(memberId) ?? [] },
    });
  }),

  http.post('*/api/v1/trainer/trainer_members/:id/notes', async ({ params, request }) => {
    const memberId = String(params.id);
    if (!entries.has(memberId)) {
      return trainerMockJson(
        { success: false, message: 'Member not found', error: 'NOT_FOUND', errorCode: 'TRAINER_NOTES.MEMBER.NOT_FOUND' },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    const json = await request.json();
    const rawText = json && typeof json === 'object' && 'text' in json && typeof json.text === 'string' ? json.text.trim() : '';
    const fingerprint = JSON.stringify({ text: rawText });
    const key = request.headers.get('Idempotency-Key');
    const scopedKey = key ? `add:${memberId}:${key}` : null;
    const replay = replayOrConflict(scopedKey, fingerprint);
    if (replay) return replay;
    if (!rawText) return validationFailure('Note is required');

    const notes = entries.get(memberId)!;
    notes.unshift({ id: `note-${notes.length + 1}`, text: rawText, date: new Date().toISOString() });
    const meta = DEFAULT_MEMBERS.find((candidate) => candidate.id === memberId);
    const response = {
      success: true,
      message: 'Note saved',
      data: { id: memberId, name: meta?.name ?? 'Member', trainerNotes: [...notes] },
    };
    if (scopedKey) idempotentResponses.set(scopedKey, { fingerprint, statusCode: StatusCodes.OK, body: response });
    return trainerMockJson(response, { status: StatusCodes.OK });
  }),

  http.patch('*/api/v1/trainer/trainer_members/:id/notes/:noteId', async ({ params, request }) => {
    const memberId = String(params.id);
    const noteId = String(params.noteId);
    if (!entries.has(memberId)) {
      return trainerMockJson(
        { success: false, message: 'Member not found', error: 'NOT_FOUND', errorCode: 'TRAINER_NOTES.MEMBER.NOT_FOUND' },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    const json = await request.json();
    const rawText = json && typeof json === 'object' && 'text' in json && typeof json.text === 'string' ? json.text.trim() : '';
    const fingerprint = JSON.stringify({ text: rawText });
    const key = request.headers.get('Idempotency-Key');
    const scopedKey = key ? `patch:${memberId}:${noteId}:${key}` : null;
    const replay = replayOrConflict(scopedKey, fingerprint);
    if (replay) return replay;
    if (!rawText) return validationFailure('Note is required');

    const notes = entries.get(memberId)!;
    const note = notes.find((candidate) => candidate.id === noteId);
    if (!note) {
      return trainerMockJson(
        { success: false, message: 'Note not found', error: 'NOT_FOUND', errorCode: 'TRAINER_NOTES.NOTE.NOT_FOUND' },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    note.text = rawText;
    const meta = DEFAULT_MEMBERS.find((candidate) => candidate.id === memberId);
    const response = {
      success: true,
      message: 'Trainer note updated.',
      data: { id: memberId, name: meta?.name ?? 'Member', trainerNotes: [...notes] },
    };
    if (scopedKey) idempotentResponses.set(scopedKey, { fingerprint, statusCode: StatusCodes.OK, body: response });
    return trainerMockJson(response, { status: StatusCodes.OK });
  }),

  http.delete('*/api/v1/trainer/trainer_members/:id/notes/:noteId', ({ params, request }) => {
    const memberId = String(params.id);
    const noteId = String(params.noteId);
    if (!entries.has(memberId)) {
      return trainerMockJson(
        { success: false, message: 'Member not found', error: 'NOT_FOUND', errorCode: 'TRAINER_NOTES.MEMBER.NOT_FOUND' },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    const fingerprint = JSON.stringify({ deleted: true, noteId });
    const key = request.headers.get('Idempotency-Key');
    const scopedKey = key ? `delete:${memberId}:${noteId}:${key}` : null;
    const replay = replayOrConflict(scopedKey, fingerprint);
    if (replay) return replay;

    const notes = entries.get(memberId)!;
    const nextNotes = notes.filter((candidate) => candidate.id !== noteId);
    entries.set(memberId, nextNotes);
    const meta = DEFAULT_MEMBERS.find((candidate) => candidate.id === memberId);
    const response = {
      success: true,
      message: 'Trainer note deleted.',
      data: { id: memberId, name: meta?.name ?? 'Member', trainerNotes: [...nextNotes] },
    };
    if (scopedKey) idempotentResponses.set(scopedKey, { fingerprint, statusCode: StatusCodes.OK, body: response });
    return trainerMockJson(response, { status: StatusCodes.OK });
  }),
];

export function resetTrainerNotesMocks() {
  entries.set('MEM-001', []);
  entries.set('MEM-002', []);
  idempotentResponses.clear();
}

export type { TrainerMembersTrainerNotesNote } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/types/TrainerMembersMembersTrainerNotesAuxiliaryTypes';
