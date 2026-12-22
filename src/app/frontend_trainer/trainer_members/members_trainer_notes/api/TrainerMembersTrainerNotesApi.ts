// RESPONSIBILITY: HTTP contract for Trainer member notes CRUD and 1:1 member selector reads.
import { StatusCodes } from 'http-status-codes';
import { apiFetch } from '@/lib/api';
import { TRAINER_MEMBERS_TRAINER_NOTES_API } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/config/trainer_members_trainer_notes.url_config';
import {
  TrainerMembersTrainerNotesResponseSchema,
  TrainerMembersTrainerNotesSelectorResponseSchema,
  type TrainerMembersTrainerNotesMemberOption,
} from '@/app/frontend_trainer/trainer_members/members_trainer_notes/schemas/TrainerMembersTrainerNotesSchemas';

export class TrainerMembersTrainerNotesApiError extends Error {
  constructor(
    message: string,
    readonly errorCode: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = 'TrainerMembersTrainerNotesApiError';
  }
}

function throwNotesApiFailure(response: unknown, fallbackCode: string): never {
  const failure = response as {
    message?: string;
    errorCode?: string;
    statusCode?: number;
  };
  throw new TrainerMembersTrainerNotesApiError(
    failure.message ?? '',
    failure.errorCode ?? fallbackCode,
    failure.statusCode ?? StatusCodes.INTERNAL_SERVER_ERROR,
  );
}

export const TrainerMembersTrainerNotesApi = {
  async fetchMemberOptions(): Promise<TrainerMembersTrainerNotesMemberOption[]> {
    const raw = await apiFetch<unknown>(TRAINER_MEMBERS_TRAINER_NOTES_API.MEMBERS_SELECTOR);
    const response = TrainerMembersTrainerNotesSelectorResponseSchema.parse(raw);
    if (!response.success) throwNotesApiFailure(response, 'NOTES_SELECTOR_FAILED');
    return response.data.members;
  },

  async detail(id: string) {
    const response = TrainerMembersTrainerNotesResponseSchema.parse(
      await apiFetch<unknown>(TRAINER_MEMBERS_TRAINER_NOTES_API.MEMBER(id)),
    );
    if (!response.success) throwNotesApiFailure(response, 'NOTES_DETAIL_FAILED');
    return response.data;
  },

  async add(id: string, text: string, idempotencyKey: string) {
    const response = TrainerMembersTrainerNotesResponseSchema.parse(
      await apiFetch<unknown>(TRAINER_MEMBERS_TRAINER_NOTES_API.NOTES(id), {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ text }),
      }),
    );
    if (!response.success) throwNotesApiFailure(response, 'NOTES_CREATE_FAILED');
    return { data: response.data, message: response.message };
  },

  async update(memberId: string, noteId: string, text: string, idempotencyKey: string) {
    const response = TrainerMembersTrainerNotesResponseSchema.parse(
      await apiFetch<unknown>(TRAINER_MEMBERS_TRAINER_NOTES_API.NOTE_ITEM(memberId, noteId), {
        method: 'PATCH',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ text }),
      }),
    );
    if (!response.success) throwNotesApiFailure(response, 'NOTES_UPDATE_FAILED');
    return { data: response.data, message: response.message };
  },

  async remove(memberId: string, noteId: string, idempotencyKey: string) {
    const response = TrainerMembersTrainerNotesResponseSchema.parse(
      await apiFetch<unknown>(TRAINER_MEMBERS_TRAINER_NOTES_API.NOTE_ITEM(memberId, noteId), {
        method: 'DELETE',
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    );
    if (!response.success) throwNotesApiFailure(response, 'NOTES_DELETE_FAILED');
    return { data: response.data, message: response.message };
  },
};
