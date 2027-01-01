'use client';
// RESPONSIBILITY: Displays member notes toolbar (search, sort, CSV export, refresh), inline note editor/delete list, and pagination.
import Link from 'next/link';
import { ArrowUpDown, Check, ChevronLeft, ChevronRight, Download, ExternalLink, Loader2, Pencil, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { TRAINER_MEMBERS_TRAINER_NOTES_ITEMS_PER_PAGE } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/config/TrainerMembersTrainerNotesConstants';
import { TRAINER_MEMBERS_TRAINER_NOTES_ROUTES } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/config/trainer_members_trainer_notes.url_config';
import type { TrainerMembersTrainerNotesMemberOption } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/schemas/TrainerMembersTrainerNotesSchemas';
import type { TrainerMembersTrainerNotesNote } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/types/TrainerMembersMembersTrainerNotesAuxiliaryTypes';

interface TrainerMembersTrainerNotesListProps {
  memberId: string;
  memberName: string;
  memberMeta?: TrainerMembersTrainerNotesMemberOption;
  rawNotesCount: number;
  filteredTotalCount: number;
  paginatedNotes: TrainerMembersTrainerNotesNote[];
  noteSearch: string;
  noteSortOrder: 'asc' | 'desc';
  currentPage: number;
  totalPages: number;
  editingNoteId: string | null;
  editingText: string;
  originalEditingText: string;
  isAnyMutationPending: boolean;
  updatePending: boolean;
  updateIsError: boolean;
  isRefreshing: boolean;
  onSearchChange: (val: string) => void;
  onToggleSort: () => void;
  onExportCsv: () => void;
  onRefresh: () => void;
  onPageChange: (page: number) => void;
  onStartEdit: (note: TrainerMembersTrainerNotesNote) => void;
  onEditingTextChange: (val: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: (noteId: string) => void;
  onRequestDelete: (noteId: string) => void;
}

function formatNoteDate(rawDate: string, locale: string): string {
  const parsed = Date.parse(rawDate);
  if (Number.isNaN(parsed)) return rawDate;
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(parsed);
}

/** Browseable, searchable, sortable, exportable, and inline-editable trainer notes list for the active member. */
export default function TrainerMembersTrainerNotesList({
  memberId,
  memberName,
  memberMeta,
  rawNotesCount,
  filteredTotalCount,
  paginatedNotes,
  noteSearch,
  noteSortOrder,
  currentPage,
  totalPages,
  editingNoteId,
  editingText,
  originalEditingText,
  isAnyMutationPending,
  updatePending,
  updateIsError,
  isRefreshing,
  onSearchChange,
  onToggleSort,
  onExportCsv,
  onRefresh,
  onPageChange,
  onStartEdit,
  onEditingTextChange,
  onCancelEdit,
  onSaveEdit,
  onRequestDelete,
}: TrainerMembersTrainerNotesListProps) {
  const t = useTranslations('TRAINER_MEMBERS');
  const locale = useLocale();
  const formatCount = (n: number) => new Intl.NumberFormat(locale).format(n);
  const startEntry = (currentPage - 1) * TRAINER_MEMBERS_TRAINER_NOTES_ITEMS_PER_PAGE + 1;
  const endEntry = Math.min(currentPage * TRAINER_MEMBERS_TRAINER_NOTES_ITEMS_PER_PAGE, filteredTotalCount);

  return (
    <>
      <div className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <p className="font-bold text-base text-text-primary">{memberName}</p>
          <span className="px-2 py-0.5 rounded-md bg-input border border-border text-xs font-mono text-text-secondary" title={memberId}>
            #{memberId.slice(-6).toUpperCase()}
          </span>
          {memberMeta?.status && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border border-border bg-success-bg text-success-text">
              {memberMeta.status}
            </span>
          )}
          {memberMeta?.fitnessGoal && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border border-border bg-info-bg text-info-text">
              {memberMeta.fitnessGoal}
            </span>
          )}
          <Link
            href={`${TRAINER_MEMBERS_TRAINER_NOTES_ROUTES.DIRECTORY}?id=${encodeURIComponent(memberId)}&view=notes`}
            className="min-h-11 px-2 inline-flex items-center gap-1 text-xs font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
          >
            <span>{t('TEXT_VIEW_PROFILE')}</span>
            <ExternalLink size={18} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {rawNotesCount > 0 && (
            <>
              <div className="relative">
                <Search size={18} strokeWidth={2} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-info-text" aria-hidden="true" />
                <input
                  type="search"
                  maxLength={120}
                  value={noteSearch}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={t('PLACEHOLDER_SEARCH_NOTES')}
                  aria-label={t('TEXT_SEARCH_NOTES_ARIA')}
                  className="h-11 min-h-11 w-52 sm:w-56 rounded-xl border border-border-input bg-input ps-9 pe-11 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
                {noteSearch && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label={t('TEXT_CLEAR_NOTES_SEARCH')}
                    className="absolute end-0 top-0 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-e-xl cursor-pointer"
                  >
                    <X size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onToggleSort}
                className="h-11 min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-input px-3.5 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <ArrowUpDown size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
                <span>{noteSortOrder === 'desc' ? t('TEXT_SORT_NEWEST_FIRST') : t('TEXT_SORT_OLDEST_FIRST')}</span>
              </button>
              {filteredTotalCount > 0 && (
                <button
                  type="button"
                  onClick={onExportCsv}
                  className="h-11 min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-success-bg px-4 text-sm font-semibold text-success-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                  data-testid="trainer_notes-export-csv"
                >
                  <Download size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{t('TEXT_EXPORT_NOTES')}</span>
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label={t('TEXT_REFRESH_NOTES')}
            title={t('TEXT_REFRESH_NOTES')}
            className="h-11 min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-info-bg px-4 text-sm font-semibold text-info-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer"
            data-testid="trainer_notes-refresh"
          >
            <RefreshCw size={18} strokeWidth={2} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
            <span>{t('TEXT_REFRESH')}</span>
          </button>
        </div>
      </div>

      {updateIsError && (
        <p role="alert" className="rounded-xl border border-danger bg-danger-bg px-4 py-2.5 text-sm text-danger-text">
          {t('TEXT_GENERIC_REQUEST_ERROR')}
        </p>
      )}

      <div className="space-y-3">
        {rawNotesCount === 0 ? (
          <p className="rounded-xl border border-border bg-card p-5 text-sm text-text-secondary">
            {t('TEXT_NO_NOTES_HAVE_BEEN_ADDED_FOR_THIS_MEMBER_YET')}
          </p>
        ) : filteredTotalCount === 0 ? (
          <div className="rounded-xl border border-border bg-card p-5 flex items-center justify-between gap-3">
            <p className="text-sm text-text-secondary">{t('TEXT_NO_MATCHING_NOTES')}</p>
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="min-h-11 rounded-lg border border-border bg-input px-3.5 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('TEXT_CLEAR_NOTES_SEARCH')}
            </button>
          </div>
        ) : (
          paginatedNotes.map((note) => (
            <article key={note.id} className="rounded-xl border border-border bg-card p-4 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <time className="text-xs font-medium text-text-secondary" dateTime={note.date}>
                  {formatNoteDate(note.date, locale)}
                </time>
                <div className="flex items-center gap-2">
                  {editingNoteId === note.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onSaveEdit(note.id)}
                        disabled={updatePending || !editingText.trim() || editingText.trim() === originalEditingText.trim()}
                        className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-border bg-success-bg text-xs font-semibold text-success-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
                      >
                        {updatePending ? (
                          <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
                        ) : (
                          <Check size={18} strokeWidth={2} aria-hidden="true" />
                        )}
                        <span>{updatePending ? t('TEXT_SAVING_CHANGES') : t('TEXT_SAVE_CHANGES')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={updatePending}
                        onClick={onCancelEdit}
                        className="min-h-11 inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-border bg-input text-xs font-semibold text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                      >
                        <X size={18} strokeWidth={2} aria-hidden="true" />
                        <span>{t('TEXT_CANCEL')}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isAnyMutationPending}
                        onClick={() => onStartEdit(note)}
                        className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-border bg-warning-bg text-xs font-semibold text-warning-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
                      >
                        <Pencil size={18} strokeWidth={2} aria-hidden="true" />
                        <span>{t('TEXT_EDIT')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isAnyMutationPending}
                        onClick={() => onRequestDelete(note.id)}
                        className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-border bg-danger-bg text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                        <span>{t('TEXT_DELETE')}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
              {editingNoteId === note.id ? (
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={editingText}
                  aria-label={t('TEXT_EDIT')}
                  onChange={(e) => onEditingTextChange(e.target.value)}
                  className="mt-2.5 w-full rounded-lg border border-border-input bg-input p-2.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
              ) : (
                <p className="mt-2 whitespace-pre-wrap text-sm text-text-primary">{note.text}</p>
              )}
            </article>
          ))
        )}

        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs text-text-secondary">
            <span>{t('TEXT_SHOWING_NOTES_RANGE', { start: formatCount(startEntry), end: formatCount(endEntry), total: formatCount(filteredTotalCount) })}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                className="min-h-11 inline-flex items-center gap-1 rounded-lg border border-border bg-input px-3 py-1 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                {t('TEXT_PREVIOUS_SHORT')}
              </button>
              <span className="font-medium text-text-primary">
                {t('TEXT_PAGE_RATIO', { current: formatCount(currentPage), total: formatCount(totalPages) })}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                className="min-h-11 inline-flex items-center gap-1 rounded-lg border border-border bg-input px-3 py-1 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 cursor-pointer"
              >
                {t('TEXT_NEXT_SHORT')}
                <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
