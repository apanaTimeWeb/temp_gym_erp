// RESPONSIBILITY: Composes the member-notes panel, member selector, confirmation dialogs, and RHF+Zod note creation form.
'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import TrainerMembersTrainerNotesConfirmDialogs from '@/app/frontend_trainer/trainer_members/members_trainer_notes/components/TrainerMembersTrainerNotesConfirmDialogs';
import TrainerMembersTrainerNotesForm from '@/app/frontend_trainer/trainer_members/members_trainer_notes/components/TrainerMembersTrainerNotesForm';
import TrainerMembersTrainerNotesHeader from '@/app/frontend_trainer/trainer_members/members_trainer_notes/components/TrainerMembersTrainerNotesHeader';
import TrainerMembersTrainerNotesList from '@/app/frontend_trainer/trainer_members/members_trainer_notes/components/TrainerMembersTrainerNotesList';
import TrainerMembersTrainerNotesSectionErrorBoundary from '@/app/frontend_trainer/trainer_members/members_trainer_notes/components/TrainerMembersTrainerNotesSectionErrorBoundary';
import {
  TRAINER_MEMBERS_TRAINER_NOTES_ITEMS_PER_PAGE,
  TRAINER_MEMBERS_TRAINER_NOTES_QUERY_MEMBER_ID,
} from '@/app/frontend_trainer/trainer_members/members_trainer_notes/config/TrainerMembersTrainerNotesConstants';
import { TRAINER_MEMBERS_TRAINER_NOTES_ROUTES } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/config/trainer_members_trainer_notes.url_config';
import { useTrainerMembersTrainerNotes } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/hooks/useTrainerMembersTrainerNotes';
import { useTrainerMembersTrainerNotesUnsavedGuard } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/hooks/useTrainerMembersTrainerNotesUnsavedGuard';
import { TrainerMembersTrainerNotesFormSchema } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/schemas/TrainerMembersTrainerNotesSchemas';
import type { TrainerMembersTrainerNotesFormValues } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/types/TrainerMembersMembersTrainerNotesAuxiliaryTypes';
import {
  downloadTrainerNotesCsv,
  filterAndSortTrainerNotes,
} from '@/app/frontend_trainer/trainer_members/members_trainer_notes/utils/TrainerMembersTrainerNotesHelpers';

/** Private Trainer member notes manager with URL member selection, live CRUD, search/sort/CSV, and unsaved draft guard. */
export default function TrainerMembersTrainerNotesMain() {
  const t = useTranslations('TRAINER_MEMBERS');
  const params = useSearchParams();
  const router = useRouter();
  const memberId = params.get(TRAINER_MEMBERS_TRAINER_NOTES_QUERY_MEMBER_ID)?.trim() ?? '';

  const { membersQuery, detail, addNote, updateNote, deleteNote } = useTrainerMembersTrainerNotes(memberId);
  const membersList = useMemo(() => membersQuery.data ?? [], [membersQuery.data]);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [originalEditingText, setOriginalEditingText] = useState('');
  const [editingText, setEditingText] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [noteSearch, setNoteSearch] = useState('');
  const [noteSortOrder, setNoteSortOrder] = useState<'desc' | 'asc'>('desc');
  const [notesPage, setNotesPage] = useState(1);

  const [addIntent, setAddIntent] = useState<{ fingerprint: string; key: string } | null>(null);
  const [updateIntent, setUpdateIntent] = useState<{ fingerprint: string; key: string } | null>(null);
  const [deleteIntent, setDeleteIntent] = useState<{ noteId: string; key: string } | null>(null);

  // Effect contract: automatically populate the first member ID when none is supplied in the URL.
  useEffect(() => {
    const firstMember = membersList[0];
    if (!memberId && !membersQuery.isPending && firstMember) {
      router.replace(`${TRAINER_MEMBERS_TRAINER_NOTES_ROUTES.LIST}?id=${encodeURIComponent(firstMember.id)}`);
    }
  }, [memberId, membersList, membersQuery.isPending, router]);

  // Effect contract: auto-dismiss temporary status banner and clear timer on unmount.
  useEffect(() => {
    if (!feedbackMessage) return undefined;
    const timerId = window.setTimeout(() => setFeedbackMessage(null), 3500);
    return () => window.clearTimeout(timerId);
  }, [feedbackMessage]);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<TrainerMembersTrainerNotesFormValues>({
    resolver: zodResolver(TrainerMembersTrainerNotesFormSchema),
    defaultValues: { text: '' },
  });

  const watchedDraft = useWatch({ control, name: 'text', defaultValue: '' }) ?? '';
  const hasDraftText = watchedDraft.trim().length > 0;
  const hasInlineEditChanges = editingNoteId !== null && editingText.trim() !== originalEditingText.trim();
  const hasUnsavedWork = (isDirty && hasDraftText) || hasInlineEditChanges;
  const isAnyMutationPending = addNote.isPending || updateNote.isPending || deleteNote.isPending;

  const { confirmNavigation, dialogRef, promptLeaveTo, stay, discardAndNavigate } =
    useTrainerMembersTrainerNotesUnsavedGuard(hasUnsavedWork && !isAnyMutationPending);

  const filteredSortedNotes = useMemo(
    () => filterAndSortTrainerNotes(detail.data?.trainerNotes ?? [], noteSearch, noteSortOrder),
    [detail.data?.trainerNotes, noteSearch, noteSortOrder],
  );

  const totalNotesPages = Math.max(1, Math.ceil(filteredSortedNotes.length / TRAINER_MEMBERS_TRAINER_NOTES_ITEMS_PER_PAGE));
  const safeNotesPage = Math.min(notesPage, totalNotesPages);
  const paginatedNotes = filteredSortedNotes.slice(
    (safeNotesPage - 1) * TRAINER_MEMBERS_TRAINER_NOTES_ITEMS_PER_PAGE,
    safeNotesPage * TRAINER_MEMBERS_TRAINER_NOTES_ITEMS_PER_PAGE,
  );
  const selectedMemberMeta = membersList.find((m) => m.id === memberId);

  const clearEditingState = () => {
    setEditingNoteId(null);
    setEditingText('');
    setOriginalEditingText('');
  };

  const handleMemberChange = (nextMemberId: string) => {
    if (!nextMemberId || nextMemberId === memberId) return;
    const nextUrl = `${TRAINER_MEMBERS_TRAINER_NOTES_ROUTES.LIST}?id=${encodeURIComponent(nextMemberId)}`;
    if (hasUnsavedWork) {
      promptLeaveTo(nextUrl);
      return;
    }
    clearEditingState();
    setNoteSearch('');
    setNotesPage(1);
    router.push(nextUrl);
  };

  const handleExportNotesCsv = () => {
    if (!detail.data) return;
    downloadTrainerNotesCsv(detail.data.id, detail.data.name, filteredSortedNotes);
  };

  const handleSaveNote = async (values: TrainerMembersTrainerNotesFormValues) => {
    if (!memberId || addNote.isPending) return;
    const fingerprint = `${memberId}:${values.text}`;
    const key = addIntent && addIntent.fingerprint === fingerprint ? addIntent.key : crypto.randomUUID();
    if (!addIntent || addIntent.fingerprint !== fingerprint) setAddIntent({ fingerprint, key });
    try {
      const response = await addNote.mutateAsync({ text: values.text, key });
      reset({ text: '' });
      setAddIntent(null);
      setNotesPage(1);
      setFeedbackMessage(response.message || t('TEXT_NOTE_SAVED_SUCCESS'));
    } catch {
      /* Inline query/mutation alert preserves error & keeps key for safe retry. */
    }
  };

  const handleUpdateNote = async (noteId: string) => {
    const cleanText = editingText.trim();
    if (!cleanText || cleanText === originalEditingText.trim() || updateNote.isPending) return;
    const fingerprint = `${memberId}:${noteId}:${cleanText}`;
    const key = updateIntent && updateIntent.fingerprint === fingerprint ? updateIntent.key : crypto.randomUUID();
    if (!updateIntent || updateIntent.fingerprint !== fingerprint) setUpdateIntent({ fingerprint, key });
    try {
      const response = await updateNote.mutateAsync({ noteId, text: cleanText, key });
      clearEditingState();
      setUpdateIntent(null);
      setFeedbackMessage(response.message || t('TEXT_NOTE_UPDATED_SUCCESS'));
    } catch {
      /* Retain idempotency key for safe retry. */
    }
  };

  const handleConfirmDeleteNote = async () => {
    if (!deleteTargetId || deleteNote.isPending) return;
    const key = deleteIntent && deleteIntent.noteId === deleteTargetId ? deleteIntent.key : crypto.randomUUID();
    if (!deleteIntent || deleteIntent.noteId !== deleteTargetId) setDeleteIntent({ noteId: deleteTargetId, key });
    try {
      const response = await deleteNote.mutateAsync({ noteId: deleteTargetId, key });
      if (editingNoteId === deleteTargetId) clearEditingState();
      setDeleteTargetId(null);
      setDeleteIntent(null);
      setFeedbackMessage(response.message || t('TEXT_NOTE_DELETED_SUCCESS'));
    } catch {
      /* Inline dialog alert preserves failure; retry reuses key. */
    }
  };

  return (
    <section className="space-y-5 p-4 sm:p-6 text-text-primary w-full" aria-labelledby="trainer-notes-title">
      <TrainerMembersTrainerNotesHeader
        memberId={memberId}
        membersList={membersList}
        isPending={membersQuery.isPending}
        isError={membersQuery.isError}
        feedbackMessage={feedbackMessage}
        onDismissFeedback={() => setFeedbackMessage(null)}
        onRetryMembers={() => void membersQuery.refetch()}
        onMemberChange={handleMemberChange}
      />

      <TrainerMembersTrainerNotesConfirmDialogs
        confirmNavigation={confirmNavigation}
        dialogRef={dialogRef}
        onStay={stay}
        onDiscardAndLeave={() =>
          discardAndNavigate(() => {
            clearEditingState();
            reset({ text: '' });
          })
        }
        deleteTargetId={deleteTargetId}
        deletePending={deleteNote.isPending}
        deleteIsError={deleteNote.isError}
        onCancelDelete={() => setDeleteTargetId(null)}
        onConfirmDelete={() => void handleConfirmDeleteNote()}
      />

      {!memberId ? (
        membersQuery.isPending ? (
          <div role="status" className="min-h-24 rounded-xl bg-skeleton-base p-5 text-text-secondary motion-safe:animate-pulse">
            {t('TEXT_LOADING_MEMBER_PROFILE')}
          </div>
        ) : (
          <p className="rounded-xl border border-border bg-card p-5 text-text-secondary">{t('TEXT_NO_MEMBER_SELECTED')}</p>
        )
      ) : detail.isPending ? (
        <div role="status" className="min-h-24 rounded-xl bg-skeleton-base p-5 text-text-secondary motion-safe:animate-pulse">
          {t('TEXT_LOADING_MEMBER_PROFILE')}
        </div>
      ) : detail.isError ? (
        <div role="alert" className="rounded-xl border border-border bg-danger-bg p-5 space-y-3">
          <p className="text-danger-text font-medium">{t('TEXT_GENERIC_REQUEST_ERROR')}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" onClick={() => void detail.refetch()}>
              {t('TEXT_RETRY')}
            </button>
            {membersList[0] && membersList[0].id !== memberId && (
              <button
                type="button"
                className="min-h-11 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                onClick={() => membersList[0] && handleMemberChange(membersList[0].id)}
              >
                {t('TEXT_SELECT_MEMBER_ACTION', { name: membersList[0].name })}
              </button>
            )}
          </div>
        </div>
      ) : detail.data ? (
        <>
          <TrainerMembersTrainerNotesSectionErrorBoundary sectionName={t('TEXT_TRAINER_NOTES')}>
            <TrainerMembersTrainerNotesList
              memberId={detail.data.id}
              memberName={detail.data.name}
              memberMeta={selectedMemberMeta}
              rawNotesCount={(detail.data.trainerNotes ?? []).length}
              filteredTotalCount={filteredSortedNotes.length}
              paginatedNotes={paginatedNotes}
              noteSearch={noteSearch}
              noteSortOrder={noteSortOrder}
              currentPage={safeNotesPage}
              totalPages={totalNotesPages}
              editingNoteId={editingNoteId}
              editingText={editingText}
              originalEditingText={originalEditingText}
              isAnyMutationPending={isAnyMutationPending}
              updatePending={updateNote.isPending}
              updateIsError={updateNote.isError}
              isRefreshing={detail.isFetching}
              onSearchChange={(val) => {
                setNoteSearch(val);
                setNotesPage(1);
              }}
              onToggleSort={() => {
                setNoteSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
                setNotesPage(1);
              }}
              onExportCsv={handleExportNotesCsv}
              onRefresh={() => void detail.refetch()}
              onPageChange={setNotesPage}
              onStartEdit={(note) => {
                setEditingNoteId(note.id);
                setEditingText(note.text);
                setOriginalEditingText(note.text);
              }}
              onEditingTextChange={setEditingText}
              onCancelEdit={clearEditingState}
              onSaveEdit={(noteId) => void handleUpdateNote(noteId)}
              onRequestDelete={setDeleteTargetId}
            />
          </TrainerMembersTrainerNotesSectionErrorBoundary>
          <TrainerMembersTrainerNotesSectionErrorBoundary sectionName={t('TEXT_ADD_NOTE')}>
            <TrainerMembersTrainerNotesForm
              register={register}
              errors={errors}
              isPending={addNote.isPending}
              isError={addNote.isError}
              hasDraftText={hasDraftText}
              onSubmit={handleSubmit(handleSaveNote, () => {
                const target = document.getElementById('trainer-notes-text');
                if (target && typeof target.scrollIntoView === 'function') {
                  target.scrollIntoView({ block: 'center' });
                }
                setFocus('text');
              })}
              onReset={() => reset({ text: '' })}
            />
          </TrainerMembersTrainerNotesSectionErrorBoundary>
        </>
      ) : (
        <p role="status" className="text-text-secondary">
          {t('TEXT_GENERIC_REQUEST_ERROR')}
        </p>
      )}
    </section>
  );
}
