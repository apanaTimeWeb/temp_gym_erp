'use client';
// RESPONSIBILITY: Page header and assigned-member selector dropdown for switching member note contexts.
import { Loader2, Users, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { TrainerMembersTrainerNotesMemberOption } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/schemas/TrainerMembersTrainerNotesSchemas';

interface TrainerMembersTrainerNotesHeaderProps {
  memberId: string;
  membersList: TrainerMembersTrainerNotesMemberOption[];
  isPending: boolean;
  isError: boolean;
  feedbackMessage: string | null;
  onDismissFeedback: () => void;
  onRetryMembers: () => void;
  onMemberChange: (nextMemberId: string) => void;
}

/** Header banner with live assigned-member switcher dropdown, retry fallback, and status toast. */
export default function TrainerMembersTrainerNotesHeader({
  memberId,
  membersList,
  isPending,
  isError,
  feedbackMessage,
  onDismissFeedback,
  onRetryMembers,
  onMemberChange,
}: TrainerMembersTrainerNotesHeaderProps) {
  const t = useTranslations('TRAINER_MEMBERS');

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-info" />
        <div className="relative">
          <h1 id="trainer-notes-title" className="text-page-title font-extrabold text-text-primary">{t('TEXT_TRAINER_NOTES')}</h1>
          <p className="text-sm text-text-secondary mt-1">{t('TEXT_TRAINER_NOTES_SUBTITLE')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <label htmlFor="trainer-notes-member-select" className="text-xs font-semibold text-text-secondary inline-flex items-center gap-1.5">
            <Users size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
            {t('TEXT_MEMBER_SELECTOR_LABEL')}
          </label>
          {isPending ? (
            <span className="inline-flex items-center gap-2 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-secondary">
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
              {t('TEXT_LOADING_MEMBERS')}
            </span>
          ) : isError ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-danger-text">{t('TEXT_MEMBERS_LOAD_FAILED')}</span>
              <button
                type="button"
                onClick={onRetryMembers}
                className="min-h-11 rounded-lg border border-border bg-input px-3 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {t('TEXT_RETRY')}
              </button>
            </div>
          ) : membersList.length === 0 ? (
            <span className="text-xs text-text-secondary rounded-xl border border-border bg-input px-3 py-2">
              {t('TEXT_NO_MEMBERS_ASSIGNED')}
            </span>
          ) : (
            <select
              id="trainer-notes-member-select"
              value={memberId}
              onChange={(e) => onMemberChange(e.target.value)}
              className="h-11 min-h-11 min-w-56 flex-1 sm:flex-initial rounded-xl border border-border-input bg-input px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              data-testid="trainer_notes-member-select"
            >
              {!memberId && <option value="">{t('TEXT_SELECT_MEMBER_PLACEHOLDER')}</option>}
              {membersList.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (#{m.id.slice(-6).toUpperCase()}){m.status ? ` — ${m.status}` : ''}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {feedbackMessage && (
        <div role="status" className="rounded-xl border border-border bg-success-bg px-4 py-2.5 text-sm font-medium text-success-text flex items-center justify-between gap-2">
          <span>{feedbackMessage}</span>
          <button
            type="button"
            onClick={onDismissFeedback}
            aria-label={t('TEXT_DISMISS_MESSAGE')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
