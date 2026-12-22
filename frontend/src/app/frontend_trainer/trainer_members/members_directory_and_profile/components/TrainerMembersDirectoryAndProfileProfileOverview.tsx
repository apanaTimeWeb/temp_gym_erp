"use client";
// RESPONSIBILITY: Renders member overview metrics, recent progress, and trainer-safe contact actions using API-backed data.
import { Target, Award, AlertTriangle, Phone } from 'lucide-react';

import { useLocale, useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileTrainerInfrastructureSkeletonBlock';

import { useTrainerMembersMemberProgressEntriesQuery } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileProfileQueries';

import { useTrainerMembersSelectedMember } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileSelectedMember';

import { TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS_LABEL_KEYS } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/TrainerMembersDirectoryAndProfileConstants';

import { TrainerMembersFormatDate, TrainerMembersFormatNumber } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileDisplayFormatters';


// DATA FLOW: selectedMemberId → TanStack Query member/progress data → TrainerMembersProfileOverview.







/**
 * @description Renders member overview metrics, recent progress, and trainer-safe contact actions using API-backed data.
 * @dependencies selectedMemberId → TanStack Query member/progress data → TrainerMembersProfileOverview.
 * @edge-case Preserves the owning feature’s loading, empty, error, permission, and recovery behavior instead of inventing fallback business data.
 */
/**
 * @description Owns the members feature UI responsibility represented by TrainerMembersProfileOverview, keeping feature behavior, state, and data ownership inside the Trainer module.
 * @dependencies Uses only documented members module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Preserves documented loading, empty, error, accessibility, responsive, and recovery behavior without inventing business fallbacks.
 */
export default function TrainerMembersProfileOverview() {
  const t = useTranslations('TRAINER_MEMBERS');
  const locale = useLocale();
  const { member: selectedMember } = useTrainerMembersSelectedMember();
  const progressQuery = useTrainerMembersMemberProgressEntriesQuery(selectedMember?.id ?? '');
  const progressEntries = progressQuery.data ?? [];
  const isPending = progressQuery.isPending;
  if (!selectedMember) return null;
  const latest = progressEntries.at(-1);
  const previous = progressEntries.at(-2);
  const weightChange = latest && previous ? latest.weightKg - previous.weightKg : null;
  const isRestricted = Boolean(selectedMember.isBlacklisted || selectedMember.status === 'BANNED' || selectedMember.status === 'SUSPENDED');
  const totalSessions = selectedMember.ptPackage?.totalSessions ?? 0;
  const completedSessions = selectedMember.ptPackage?.completedSessions ?? 0;
  const completedPercent = totalSessions > 0 ? Math.min(100, Math.round((completedSessions / totalSessions) * 100)) : 0;
  const remainingSessions = selectedMember.ptPackage?.remainingSessions ?? Math.max(0, totalSessions - completedSessions);

  return <div className="space-y-5">
    {isRestricted && (
      <div className="bg-danger-bg border border-danger rounded-xl p-3.5 flex items-start gap-3 text-xs text-danger-text font-medium" role="alert" data-testid="trainer_members-blacklist-alert">
        <AlertTriangle size={18} className="shrink-0 mt-0.5 text-danger-text" aria-hidden="true" />
        <div>
          <p className="font-bold text-sm">{t('TEXT_ACCOUNT_RESTRICTED_WITH_STATUS', { status: selectedMember.status })}</p>
          <p className="mt-0.5">{selectedMember.blacklistReason || t('TEXT_MEMBER_RESTRICTED_FALLBACK')}</p>
        </div>
      </div>
    )}
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
    <div className="xl:col-span-2 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-card border border-border p-4 rounded-xl"><p className="text-xs text-text-secondary mb-1">{t("TEXT_FITNESS_GOAL")}</p><p className="text-sm font-semibold text-text-primary">{displayValue(selectedMember.fitnessGoal)}</p></div>
        <div className="bg-card border border-border p-4 rounded-xl"><p className="text-xs text-text-secondary mb-1">{t("TEXT_DAYS_SINCE_LAST_CHECK_IN")}</p><p className="text-sm font-semibold text-text-primary">{displayValue(selectedMember.daysSinceLastCheckIn)}</p></div>
      </div>
      {(selectedMember.isPT || selectedMember.ptPackage) && (
        <div className="bg-card border border-border p-5 rounded-xl space-y-3" data-testid="trainer_members-pt-session-balance-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary-subtle text-primary-text flex items-center justify-center">
                <Award size={18} strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-text-secondary font-medium">{selectedMember.plan?.name ?? t('TEXT_PERSONAL_TRAINING_PLAN')}</p>
                <h3 className="text-sm font-bold text-text-primary">{selectedMember.ptPackage?.packageName ?? t('TEXT_PERSONAL_TRAINING_ONE_ON_ONE')}</h3>
              </div>
            </div>
            {selectedMember.ptPackage && typeof selectedMember.ptPackage.remainingSessions === 'number' && selectedMember.ptPackage.remainingSessions <= 2 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning" role="alert" data-testid="trainer_members-pt-low-balance-alert">
                <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
                {t('TEXT_LOW_BALANCE_REMAINING', { count: TrainerMembersFormatNumber(selectedMember.ptPackage.remainingSessions, locale) })}
              </span>
            )}
          </div>
          {totalSessions > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
                <span>
                  {t('TEXT_COMPLETED_SESSIONS_RATIO', {
                    completed: TrainerMembersFormatNumber(completedSessions, locale),
                    total: TrainerMembersFormatNumber(totalSessions, locale),
                  })}
                </span>
                <span>{TrainerMembersFormatNumber(completedPercent, locale)}%</span>
              </div>
              <div
                role="progressbar"
                aria-label={t('TEXT_COMPLETED_SESSIONS_RATIO', {
                  completed: TrainerMembersFormatNumber(completedSessions, locale),
                  total: TrainerMembersFormatNumber(totalSessions, locale),
                })}
                aria-valuenow={completedPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="w-full h-2.5 bg-input rounded-full overflow-hidden"
              >
                <svg className="block w-full h-full" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
                  <rect x="0" y="0" width={completedPercent} height="10" rx="5" fill="currentColor" className="text-primary-text motion-safe:transition-all motion-safe:duration-300" />
                </svg>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-center">
                <div className="bg-input rounded-lg p-2">
                  <p className="text-xs text-text-secondary">{t('TEXT_TOTAL')}</p>
                  <p className="text-sm font-bold text-text-primary">{TrainerMembersFormatNumber(totalSessions, locale)}</p>
                </div>
                <div className="bg-input rounded-lg p-2">
                  <p className="text-xs text-text-secondary">{t('TEXT_COMPLETED')}</p>
                  <p className="text-sm font-bold text-text-primary">{TrainerMembersFormatNumber(completedSessions, locale)}</p>
                </div>
                <div className="bg-input rounded-lg p-2">
                  <p className="text-xs text-text-secondary">{t('TEXT_REMAINING')}</p>
                  <p className={`text-sm font-bold ${remainingSessions <= 2 ? 'text-warning-text font-extrabold' : 'text-text-primary'}`}>
                    {TrainerMembersFormatNumber(remainingSessions, locale)}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-text-secondary">{t('TEXT_PT_TRACKER_PENDING')}</p>
          )}
        </div>
      )}
      <div><h3 className="font-semibold text-text-primary mb-3">{t("TEXT_PHYSICAL_PROGRESS")}</h3><div className="bg-card border border-border p-4 rounded-xl min-h-48">
        {isPending ? <div className="space-y-4" aria-busy="true">{[1,2,3].map((row) => <TrainerInfrastructureSkeletonBlock key={row} className="h-4 rounded" />)}</div> : progressQuery.isError ? <div role="alert" className="space-y-2 text-sm text-danger-text"><p>{t('TEXT_UNABLE_TO_LOAD_PROGRESS_DATA_RETRY_THE_P_82DE8426')}</p><button type="button" onClick={() => void progressQuery.refetch()} className="min-h-11 rounded-lg px-3 font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{t('TEXT_REFRESH')}</button></div> : latest ? <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm text-text-secondary">{t("TEXT_LATEST")}{TrainerMembersFormatDate(latest.date, locale)}</span><span className="text-sm font-semibold text-text-primary">{latest.weightKg == null ? '—' : TrainerMembersFormatNumber(latest.weightKg, locale)} {t("TEXT_KG")}</span></div><div className="grid grid-cols-2 sm:grid-cols-4 gap-3"><div><p className="text-xs text-text-secondary">{t("TEXT_BMI")}</p><p className="font-semibold text-text-primary">{latest.bmi == null ? '—' : TrainerMembersFormatNumber(latest.bmi, locale)}</p></div><div><p className="text-xs text-text-secondary">{t("TEXT_BODY_FAT_13AEEC")}</p><p className="font-semibold text-text-primary">{displayValue(latest.bodyFatPercent)}{latest.bodyFatPercent != null ? '%' : ''}</p></div><div><p className="text-xs text-text-secondary">{t("TEXT_MUSCLE_MASS")}</p><p className="font-semibold text-text-primary">{displayValue(latest.muscleMassKg)}{latest.muscleMassKg != null ? t("TEXT_KG_77C51F") : ''}</p></div><div><p className="text-xs text-text-secondary">{t("TEXT_WEIGHT_CHANGE")}</p><p className="font-semibold text-text-primary">{weightChange == null ? '—' : `${weightChange > 0 ? '+' : ''}${TrainerMembersFormatNumber(weightChange, locale)} ${t('TEXT_KG')}`}</p></div></div></div> : <p className="text-sm text-text-secondary">{t("TEXT_NO_PROGRESS_MEASUREMENTS_AVAILABLE")}</p>}
      </div></div>
    </div>
    <div><h3 className="font-semibold text-text-primary mb-3">{t("TEXT_MEMBER_ACTIONS")}</h3><div className="bg-floating rounded-xl p-4 mb-4 border border-border"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-primary-subtle text-primary-text flex items-center justify-center"><Target size={18} strokeWidth={2} aria-hidden="true" /></div><div><p className="text-xs text-text-secondary">{t("TEXT_COACHING_STATUS")}</p><p className="text-sm font-semibold text-text-primary">{t(TRAINER_MEMBERS_MEMBER_PROGRESS_STATUS_LABEL_KEYS[selectedMember.progressStatus ?? ''] ?? 'TEXT_PROGRESS_UNKNOWN')}</p></div></div></div>{selectedMember.phone && (<div className="flex flex-col gap-2"><a href={`tel:${selectedMember.phone.replace(/[^0-9+]/g, '')}`} className="min-h-11 flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl justify-center bg-input text-text-primary border border-border hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"><Phone size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_CALL_MEMBER')}</a></div>)}</div>
  </div>
  </div>;
}
