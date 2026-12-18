"use client";
// RESPONSIBILITY: Renders the Personal Profile left-rail snapshot: readiness progress, active focus areas, and read-only credentials.
import { Award, CheckCircle2, Globe, PhoneCall, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import { TRAINER_PROFILE_SPECIALIZATIONS } from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileProfileConstants';
import type { TrainerProfileData } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountPersonalProfileProfileTypes';

export interface TrainerProfileSidebarSnapshotProps {
  user: Pick<TrainerProfileData, 'email'> & Partial<TrainerProfileData>;
  watchedSpecs: string[];
  hasBasicInfo: boolean;
  hasSpecs: boolean;
  hasBio: boolean;
  hasPayoutReady: boolean;
  completedSteps: number;
  completionPct: number;
}

export default function TrainerAccountPersonalProfileSidebarSnapshot({
  user,
  watchedSpecs,
  hasBasicInfo,
  hasSpecs,
  hasBio,
  hasPayoutReady,
  completedSteps,
  completionPct,
}: TrainerProfileSidebarSnapshotProps) {
  const t = useTranslations('TRAINER_PROFILE');

  const checklistItems = [
    { key: 'contact', label: t('TEXT_READINESS_CONTACT'), done: hasBasicInfo },
    { key: 'specializations', label: t('TEXT_READINESS_SPECIALIZATIONS'), done: hasSpecs },
    { key: 'bio', label: t('TEXT_READINESS_BIO'), done: hasBio },
    { key: 'payout', label: t('TEXT_READINESS_PAYOUT'), done: hasPayoutReady },
  ];

  return (
    <aside className="xl:col-span-4 space-y-6 xl:sticky xl:top-6">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">
              {t('TEXT_PROFILE_READINESS')}
            </p>
            <p className="text-2xl font-extrabold text-text-primary mt-0.5 tabular-nums">
              {completionPct}%
            </p>
          </div>
          <span
            className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
              completionPct === 100
                ? 'border-border bg-success-bg text-success-text'
                : 'border-border bg-warning-bg text-warning-text'
            }`}
          >
            {t('TEXT_STEPS_COMPLETE', { completed: completedSteps, total: 4 })}
          </span>
        </div>

        <div
          className="h-2 w-full rounded-full bg-input overflow-hidden"
          role="progressbar"
          aria-label={t('TEXT_PROFILE_READINESS')}
          aria-valuenow={completionPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <svg viewBox="0 0 100 1" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
            <rect width={completionPct} height="1" fill="currentColor" className="text-primary" />
          </svg>
        </div>

        <div className="space-y-2 pt-1">
          {checklistItems.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between text-xs rounded-xl border border-border bg-surface-highlight px-3 py-2"
            >
              <span className={item.done ? 'text-text-primary font-medium' : 'text-text-secondary'}>
                {item.label}
              </span>
              {item.done ? (
                <CheckCircle2 size={18} strokeWidth={2} className="text-success shrink-0" aria-hidden="true" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-border shrink-0" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <Sparkles size={18} strokeWidth={2} className="text-info shrink-0" aria-hidden="true" />
            <span>{t('TEXT_ACTIVE_FOCUS_AREAS')}</span>
          </h2>
          <span className="text-xs font-semibold text-text-secondary tabular-nums">
            {t('TEXT_SPECIALIZATION_COUNT_SHORT', { count: watchedSpecs.length, max: 10 })}
          </span>
        </div>
        {watchedSpecs.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {watchedSpecs.map((spec) => {
              const match = TRAINER_PROFILE_SPECIALIZATIONS.find((item) => item.value === spec);
              return (
                <span
                  key={spec}
                  className="inline-flex items-center rounded-lg border border-border bg-info-bg px-2.5 py-1 text-xs font-semibold text-info-text"
                >
                  {match ? t(match.labelKey) : spec}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-text-secondary">{t('TEXT_SELECT_SPECIALIZATIONS_HINT')}</p>
        )}
      </section>

      {(user.certifications?.length || user.languagesSpoken?.length || user.emergencyContact) && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
          <h2 className="text-sm font-bold text-text-primary">{t('TEXT_CREDENTIALS_ADDITIONAL_INFO')}</h2>

          {user.certifications && user.certifications.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Award size={18} strokeWidth={2} className="text-warning shrink-0" aria-hidden="true" />
                <span>{t('TEXT_CERTIFICATIONS')}</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {user.certifications.map((cert) => (
                  <span key={cert} className="rounded-lg border border-border bg-input px-2.5 py-1 text-xs font-medium text-text-primary">
                    {cert}
                  </span>
                ))}
              </div>
            </div>
          )}

          {user.languagesSpoken && user.languagesSpoken.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Globe size={18} strokeWidth={2} className="text-info shrink-0" aria-hidden="true" />
                <span>{t('TEXT_LANGUAGES_SPOKEN')}</span>
              </p>
              <p className="text-xs text-text-primary">{user.languagesSpoken.join(', ')}</p>
            </div>
          )}

          {user.emergencyContact && (
            <div className="space-y-1 rounded-xl border border-border bg-surface-highlight p-3">
              <p className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <PhoneCall size={18} strokeWidth={2} className="text-danger shrink-0" aria-hidden="true" />
                <span>{t('TEXT_EMERGENCY_CONTACT')}</span>
              </p>
              <p className="text-xs font-semibold text-text-primary">
                {displayValue(user.emergencyContact.name)} ({displayValue(user.emergencyContact.relation)})
              </p>
              <p className="text-xs text-text-secondary font-mono">{displayValue(user.emergencyContact.phone)}</p>
            </div>
          )}
        </section>
      )}
    </aside>
  );
}
