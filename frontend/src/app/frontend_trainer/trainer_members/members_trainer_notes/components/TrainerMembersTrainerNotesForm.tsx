'use client';
// RESPONSIBILITY: RHF+Zod validated new-note creation form with clear-draft button and accessible error states.
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { FormEventHandler } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { TrainerMembersTrainerNotesFormValues } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/types/TrainerMembersMembersTrainerNotesAuxiliaryTypes';

interface TrainerMembersTrainerNotesFormProps {
  register: UseFormRegister<TrainerMembersTrainerNotesFormValues>;
  errors: FieldErrors<TrainerMembersTrainerNotesFormValues>;
  isPending: boolean;
  isError: boolean;
  hasDraftText: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onReset: () => void;
}

/** Controlled RHF+Zod textarea and action bar for appending a new trainer note. */
export default function TrainerMembersTrainerNotesForm({
  register,
  errors,
  isPending,
  isError,
  hasDraftText,
  onSubmit,
  onReset,
}: TrainerMembersTrainerNotesFormProps) {
  const t = useTranslations('TRAINER_MEMBERS');

  return (
    <form
      noValidate
      className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-card"
      onSubmit={onSubmit}
    >
      <label htmlFor="trainer-notes-text" className="block text-sm font-semibold">
        {t('TEXT_ADD_NOTE')}
      </label>
      <textarea
        id="trainer-notes-text"
        rows={4}
        maxLength={2000}
        disabled={isPending}
        placeholder={t('PLACEHOLDER_NOTE_INPUT')}
        aria-invalid={Boolean(errors.text)}
        aria-describedby={errors.text ? 'trainer-notes-validation' : undefined}
        {...register('text')}
        className="min-h-24 w-full rounded-lg border border-border-input bg-input p-3 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      />
      {errors.text && (
        <p id="trainer-notes-validation" role="alert" className="text-sm text-danger-text">
          {errors.text.message === 'ERR_NOTE_TOO_LONG'
            ? t('ERR_NOTE_TOO_LONG')
            : `${t('TEXT_NOTE')} ${t('TEXT_REQUIRED')}`}
        </p>
      )}
      {isError && (
        <p role="alert" className="text-sm text-danger-text">
          {t('TEXT_GENERIC_REQUEST_ERROR')}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          disabled={isPending}
          type="submit"
          className="min-h-11 inline-flex items-center gap-2 rounded-lg bg-primary px-5 font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          data-testid="trainer_notes-save-button"
        >
          {isPending ? (
            <>
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
              <span>{t('TEXT_SAVING_NOTE')}</span>
            </>
          ) : (
            t('TEXT_SAVE_NOTE')
          )}
        </button>
        {hasDraftText && !isPending && (
          <button
            type="button"
            onClick={onReset}
            className="min-h-11 rounded-lg border border-border bg-input px-4 text-sm font-semibold text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('TEXT_CLEAR_DRAFT')}
          </button>
        )}
      </div>
    </form>
  );
}
