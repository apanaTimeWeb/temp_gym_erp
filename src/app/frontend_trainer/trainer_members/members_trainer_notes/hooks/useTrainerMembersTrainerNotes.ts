'use client';
// DATA FLOW: Member Notes UI -> notes query/mutation hook -> Notes API client -> TanStack Query cache -> notes UI.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import { TrainerMembersTrainerNotesApi } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/api/TrainerMembersTrainerNotesApi';
import {
  TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS,
  type TrainerMembersTrainerNotesQueryScope,
} from '@/app/frontend_trainer/trainer_members/members_trainer_notes/config/TrainerMembersTrainerNotesQueryKeys';

function resolveNotesScope(): TrainerMembersTrainerNotesQueryScope | undefined {
  const user = typeof getUser === 'function' ? getUser() : null;
  if (!user) return undefined;
  const tenantId = user.tenantId ?? user.gymId;
  const userId = user.id;
  if (!tenantId && !userId) return undefined;
  return { ...(tenantId ? { tenantId } : {}), ...(userId ? { userId } : {}) };
}

/** Owns member selector query, selected member detail query, and idempotent note CRUD mutations. */
export function useTrainerMembersTrainerNotes(id: string) {
  const client = useQueryClient();
  const scope = resolveNotesScope();

  const membersQuery = useQuery({
    queryKey: TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS.selector(scope),
    queryFn: () => TrainerMembersTrainerNotesApi.fetchMemberOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const detail = useQuery({
    queryKey: TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS.detail(id, scope),
    queryFn: () => TrainerMembersTrainerNotesApi.detail(id),
    enabled: id.length > 0,
  });

  const invalidateNotes = () => {
    void client.invalidateQueries({ queryKey: TRAINER_MEMBERS_TRAINER_NOTES_QUERY_KEYS.detail(id, scope) });
    void client.invalidateQueries({ queryKey: ['trainer_members', 'detail', id] });
  };

  const addNote = useMutation({
    mutationFn: ({ text, key }: { text: string; key: string }) => TrainerMembersTrainerNotesApi.add(id, text, key),
    onSuccess: invalidateNotes,
  });

  const updateNote = useMutation({
    mutationFn: ({ noteId, text, key }: { noteId: string; text: string; key: string }) =>
      TrainerMembersTrainerNotesApi.update(id, noteId, text, key),
    onSuccess: invalidateNotes,
  });

  const deleteNote = useMutation({
    mutationFn: ({ noteId, key }: { noteId: string; key: string }) =>
      TrainerMembersTrainerNotesApi.remove(id, noteId, key),
    onSuccess: invalidateNotes,
  });

  return { membersQuery, detail, addNote, updateNote, deleteNote };
}
