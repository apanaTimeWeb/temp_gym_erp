// RESPONSIBILITY: HTTP contract for Trainer member notes CRUD and 1:1 member selector reads.
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/api';
import { TRAINER_MEMBERS_TRAINER_NOTES_API } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/config/trainer_members_trainer_notes.url_config';
import {
  TrainerMembersTrainerNotesResponseSchema,
  TrainerMembersTrainerNotesSelectorResponseSchema,
  type TrainerMembersTrainerNotesMemberOption,
} from '@/app/frontend_trainer/trainer_members/members_trainer_notes/schemas/TrainerMembersTrainerNotesSchemas';

export const TrainerMembersTrainerNotesApi = {
  async fetchMemberOptions(): Promise<TrainerMembersTrainerNotesMemberOption[]> {
    const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_MEMBERS_TRAINER_NOTES_API.MEMBERS_SELECTOR);
    const response = TrainerMembersTrainerNotesSelectorResponseSchema.parse(raw);
    if (!response.success) throw new Error(response.message);
    return response.data.members;
  },

  async detail(id: string) {
    const response = TrainerMembersTrainerNotesResponseSchema.parse(
      await apiFetch<ApiResponse<unknown>>(TRAINER_MEMBERS_TRAINER_NOTES_API.MEMBER(id)),
    );
    if (!response.success) throw new Error(response.message);
    return response.data;
  },

  async add(id: string, text: string, idempotencyKey: string) {
    const response = TrainerMembersTrainerNotesResponseSchema.parse(
      await apiFetch<ApiResponse<unknown>>(TRAINER_MEMBERS_TRAINER_NOTES_API.NOTES(id), {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ text }),
      }),
    );
    if (!response.success) throw new Error(response.message);
    return { data: response.data, message: response.message };
  },

  async update(memberId: string, noteId: string, text: string, idempotencyKey: string) {
    const response = TrainerMembersTrainerNotesResponseSchema.parse(
      await apiFetch<ApiResponse<unknown>>(TRAINER_MEMBERS_TRAINER_NOTES_API.NOTE_ITEM(memberId, noteId), {
        method: 'PATCH',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ text }),
      }),
    );
    if (!response.success) throw new Error(response.message);
    return { data: response.data, message: response.message };
  },

  async remove(memberId: string, noteId: string, idempotencyKey: string) {
    const response = TrainerMembersTrainerNotesResponseSchema.parse(
      await apiFetch<ApiResponse<unknown>>(TRAINER_MEMBERS_TRAINER_NOTES_API.NOTE_ITEM(memberId, noteId), {
        method: 'DELETE',
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    );
    if (!response.success) throw new Error(response.message);
    return { data: response.data, message: response.message };
  },
};
