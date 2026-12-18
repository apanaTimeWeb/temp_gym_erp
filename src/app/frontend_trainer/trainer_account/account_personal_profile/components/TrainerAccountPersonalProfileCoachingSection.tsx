"use client";
// RESPONSIBILITY: Specializations selector and professional bio section for the Trainer Personal Profile form.
import { Check, Dumbbell } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';
import type { UseFormReturn } from 'react-hook-form';

import { TRAINER_PROFILE_SPECIALIZATIONS } from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileProfileConstants';
import type { TrainerProfileFormValues } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountPersonalProfileProfileTypes';

export interface TrainerProfileCoachingSectionProps {
  profileForm: UseFormReturn<TrainerProfileFormValues>;
  watchedSpecs: string[];
  watchedBio: string;
}

/** Renders specialization toggles and bio input for the Trainer personal profile form. */
export default function TrainerAccountPersonalProfileCoachingSection({
  profileForm,
  watchedSpecs,
  watchedBio,
}: TrainerProfileCoachingSectionProps) {
  const t = useTranslations('TRAINER_PROFILE');
  const { errors } = profileForm.formState;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl border border-border bg-info-bg text-info-text flex items-center justify-center shrink-0">
            <Dumbbell size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-text-primary">{t('TEXT_COACHING_PROFILE_TITLE')}</h2>
            <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_COACHING_PROFILE_SUBTITLE')}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-border bg-input px-2.5 py-1 text-xs font-semibold text-text-secondary tabular-nums">
          {t('TEXT_SPECIALIZATION_SELECTED_COUNT', { count: watchedSpecs.length, max: 10 })}
        </span>
      </div>

      <Controller
        control={profileForm.control}
        name="specialization"
        render={({ field }) => (
          <div>
            <span className="block text-sm font-medium text-text-secondary mb-2.5">{t('TEXT_SPECIALIZATION')}</span>
            <div className="flex flex-wrap gap-2">
              {TRAINER_PROFILE_SPECIALIZATIONS.map((item) => {
                const selected = field.value.includes(item.value);
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      field.onChange(
                        selected ? field.value.filter((value) => value !== item.value) : [...field.value, item.value],
                      )
                    }
                    className={`min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                      selected
                        ? 'border-primary bg-primary-subtle text-primary-text'
                        : 'bg-input text-text-secondary border-border hover:bg-surface-hover hover:text-text-primary'
                    }`}
                    data-testid={`trainer_profile-profile-specialization-${item.value}`}
                  >
                    {selected && <Check size={16} strokeWidth={2} aria-hidden="true" />}
                    <span>{t(item.labelKey)}</span>
                  </button>
                );
              })}
            </div>
            {errors.specialization && (
              <p className="text-xs text-danger mt-2" id="trainer-profile-specialization-error">
                {t(errors.specialization.message ?? 'TEXT_VALIDATION_ERROR')}
              </p>
            )}
          </div>
        )}
      />

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="trainer-profile-bio" className="block text-sm font-medium text-text-secondary">
            {t('TEXT_PROFESSIONAL_BIO')}
          </label>
          <span className="text-xs text-text-secondary tabular-nums">{watchedBio.length}/500</span>
        </div>
        <textarea
          id="trainer-profile-bio"
          rows={3}
          {...profileForm.register('bio')}
          aria-invalid={Boolean(errors.bio)}
          aria-describedby={errors.bio ? 'trainer-profile-bio-error' : undefined}
          placeholder={t('PLACEHOLDER_PROFESSIONAL_BIO')}
          className={`w-full px-4 py-3 bg-input border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring resize-y ${
            errors.bio ? 'border-danger' : 'border-border-input'
          }`}
          data-testid="trainer_profile-trainerprofilemain-input-bio"
        />
        {errors.bio && (
          <p className="text-xs text-danger mt-1" id="trainer-profile-bio-error">
            {t(errors.bio.message ?? 'TEXT_VALIDATION_ERROR')}
          </p>
        )}
      </div>
    </section>
  );
}
