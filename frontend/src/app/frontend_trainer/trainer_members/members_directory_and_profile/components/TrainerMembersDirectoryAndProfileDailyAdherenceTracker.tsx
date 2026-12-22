"use client";
// RESPONSIBILITY: Renders daily meal check-in and hydration tracking from real assigned diet meals.
import { Check, CheckCircle2, Droplets } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { TrainerMembersFormatNumber } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileDisplayFormatters';

interface DailyAdherenceTrackerProps {
  dietMeals?: (string | { name?: string; time?: string; items?: string; description?: string })[];
  consumedMeals: Record<number, boolean>;
  onToggleMeal: (index: number) => void;
  waterMl: number;
  onAddWater: (amount: number) => void;
  onResetWater: () => void;
  complianceNote: string;
  onChangeComplianceNote: (note: string) => void;
  logSaved: boolean;
  onSaveCompliance: () => void;
}

/** Interactive daily meal adherence and hydration log driven by assigned plan meals. */
export function TrainerMembersDirectoryAndProfileDailyAdherenceTracker({
  dietMeals,
  consumedMeals,
  onToggleMeal,
  waterMl,
  onAddWater,
  onResetWater,
  complianceNote,
  onChangeComplianceNote,
  logSaved,
  onSaveCompliance,
}: DailyAdherenceTrackerProps) {
  const t = useTranslations('TRAINER_MEMBERS');
  const locale = useLocale();
  const mealList = dietMeals ?? [];
  const waterLiters = TrainerMembersFormatNumber(Number((waterMl / 1000).toFixed(1)), locale);

  return (
    <div className="bg-input border border-border rounded-xl p-5 space-y-4" data-testid="trainer_members-meal-adherence-tracker">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2">
          <CheckCircle2 size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />
          <div>
            <h4 className="text-sm font-bold text-text-primary">{t('TEXT_ADHERENCE_TITLE')}</h4>
            <p className="text-xs text-text-secondary">{t('TEXT_ADHERENCE_SUBTITLE')}</p>
          </div>
        </div>
        {logSaved ? (
          <span className="text-xs font-bold text-success-text bg-success-bg px-3 py-1 rounded-full inline-flex items-center gap-1.5 border border-border">
            <Check size={18} strokeWidth={2} aria-hidden="true" />
            {t('TEXT_ADHERENCE_LOG_SAVED')}
          </span>
        ) : (
          <button
            type="button"
            onClick={onSaveCompliance}
            className="min-h-11 px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-semibold hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('TEXT_SAVE_ADHERENCE')}
          </button>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">{t('TEXT_MEALS_CHECKIN')}</p>
        {mealList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-4 text-xs text-text-secondary">
            {t('TEXT_NO_MEALS_ASSIGNED_FOR_ADHERENCE')}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {mealList.map((meal, index) => {
              const mealTitle =
                typeof meal === 'string' ? meal : meal.name || t('TEXT_MEAL_FALLBACK_LABEL', { number: index + 1 });
              const isChecked = Boolean(consumedMeals[index]);
              return (
                <button
                  key={`compliance-meal-${index}`}
                  type="button"
                  onClick={() => onToggleMeal(index)}
                  aria-pressed={isChecked}
                  className={`min-h-11 p-3 rounded-xl border text-start flex items-center justify-between gap-2 motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    isChecked
                      ? 'bg-success-bg border-success text-text-primary'
                      : 'bg-card border-border text-text-secondary hover:border-primary'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-bold text-text-secondary">#{index + 1}</span>
                    <span className="text-xs font-semibold text-text-primary truncate">{mealTitle}</span>
                  </div>
                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded-md shrink-0 ${
                      isChecked ? 'bg-success text-on-success' : 'bg-input text-text-secondary'
                    }`}
                  >
                    {isChecked ? t('TEXT_MEAL_CONSUMED') : t('TEXT_PENDING')}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-card border border-border rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-info-bg text-info-text flex items-center justify-center shrink-0">
            <Droplets size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-text-secondary uppercase">{t('TEXT_HYDRATION_TRACKER')}</p>
            <p className="text-base font-bold text-text-primary">
              {waterLiters}L <span className="text-xs text-text-secondary font-normal">{t('TEXT_HYDRATION_TARGET')}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onAddWater(250)}
            className="min-h-11 px-3 py-2 rounded-lg border border-border text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            +250 ml
          </button>
          <button
            type="button"
            onClick={() => onAddWater(500)}
            className="min-h-11 px-3 py-2 rounded-lg border border-border text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            +500 ml
          </button>
          <button
            type="button"
            onClick={onResetWater}
            className="min-h-11 px-3 py-2 text-xs font-semibold text-text-secondary hover:text-danger-text cursor-pointer"
          >
            {t('TEXT_RESET')}
          </button>
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="adherence-notes" className="text-xs font-semibold text-text-secondary uppercase">
          {t('TEXT_DIET_FEEDBACK_LABEL')}
        </label>
        <textarea
          id="adherence-notes"
          rows={2}
          value={complianceNote}
          onChange={(e) => onChangeComplianceNote(e.target.value)}
          placeholder={t('PLACEHOLDER_DIET_FEEDBACK')}
          className="w-full px-3 py-2 rounded-xl bg-card border border-border-input text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
      </div>
    </div>
  );
}
