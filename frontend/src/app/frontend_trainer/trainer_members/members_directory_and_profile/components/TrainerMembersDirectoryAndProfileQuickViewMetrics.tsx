"use client";
// RESPONSIBILITY: Renders physical metrics and assigned program summary grids inside the member Quick View modal.
import { Activity, Calendar, Dumbbell, HeartPulse, MapPin, User, UtensilsCrossed } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import { TRAINER_MEMBERS_BILLING_CYCLE_LABEL_KEYS } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/TrainerMembersDirectoryAndProfileConstants';
import {
  TrainerMembersFormatDate,
  TrainerMembersFormatNumber,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileDisplayFormatters';
import type { TrainerMembersMember } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileTypes';

interface TrainerMembersQuickViewMetricsProps {
  member: TrainerMembersMember;
  locale: string;
}

/** Physical metrics & membership assignment summary grids for member Quick View. */
export default function TrainerMembersDirectoryAndProfileQuickViewMetrics({
  member,
  locale,
}: TrainerMembersQuickViewMetricsProps) {
  const t = useTranslations('TRAINER_MEMBERS');

  const physicalStats = [
    {
      label: `${t('TEXT_AGE')} / ${t('TEXT_GENDER')}`,
      value: `${member.age == null ? '—' : TrainerMembersFormatNumber(member.age, locale)} / ${displayValue(member.gender)}`,
    },
    {
      label: `${t('TEXT_HEIGHT')} / ${t('TEXT_WEIGHT')}`,
      value: `${member.heightCm == null ? '—' : `${TrainerMembersFormatNumber(member.heightCm, locale)} ${t('TEXT_CM')}`} / ${
        member.weightKg == null ? '—' : `${TrainerMembersFormatNumber(member.weightKg, locale)} ${t('TEXT_KG')}`
      }`,
    },
    {
      label: t('TEXT_FITNESS_GOAL'),
      value: displayValue(member.fitnessGoal),
    },
    {
      label: t('TEXT_WORKOUT_HISTORY'),
      value: displayValue(member.lastWorkout),
    },
    {
      label: t('TEXT_DAYS_SINCE_LAST_CHECK_IN'),
      value: member.daysSinceLastCheckIn == null ? '—' : TrainerMembersFormatNumber(member.daysSinceLastCheckIn, locale),
    },
    {
      label: t('TEXT_BMI_LEVEL_LABEL'),
      value: `${member.bmi == null ? '—' : TrainerMembersFormatNumber(member.bmi, locale)} · ${displayValue(member.fitnessLevel)}`,
    },
  ];

  return (
    <>
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-info-text flex items-center gap-1.5 mb-2.5">
          <Activity size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('TEXT_PHYSICAL_TRAINING_METRICS')}</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {physicalStats.map((stat) => (
            <div key={stat.label} className="rounded-xl border border-border bg-input p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary truncate">{stat.label}</p>
              <p className="text-sm font-semibold text-text-primary mt-1 truncate">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-success-text flex items-center gap-1.5 mb-2.5">
          <Calendar size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('TEXT_MEMBERSHIP_ASSIGNED_PROGRAMS')}</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-border bg-input p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{t('TEXT_BRANCH_LABEL')}</p>
            <p className="text-sm font-semibold text-text-primary mt-1 flex items-center gap-1 truncate">
              <MapPin size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
              <span className="truncate">{displayValue(member.branch)}</span>
            </p>
          </div>
          <div className="rounded-xl border border-border bg-input p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{t('TEXT_PLAN_BILLING_LABEL')}</p>
            <p className="text-sm font-semibold text-text-primary mt-1 truncate">
              {displayValue(member.plan?.name)} ·{' '}
              {t(TRAINER_MEMBERS_BILLING_CYCLE_LABEL_KEYS[member.billingCycle] ?? 'TEXT_UNKNOWN')}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-input p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              {t('TEXT_JOIN_DATE')} / {t('TEXT_EXPIRY_DATE')}
            </p>
            <p className="text-xs font-semibold text-text-primary mt-1 tabular-nums">
              {TrainerMembersFormatDate(member.joinDate, locale)} → {TrainerMembersFormatDate(member.expiryDate, locale)}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-success-bg p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-success-text flex items-center gap-1">
              <UtensilsCrossed size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_DIET_PLAN')}</span>
            </p>
            <p className="text-sm font-semibold text-text-primary mt-1 truncate">
              {member.assignedDiet?.name ??
                (member.assignedDietId ? t('TEXT_PLAN_NUMBER', { id: member.assignedDietId }) : t('TEXT_NOT_ASSIGNED'))}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-warning-bg p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-warning-text flex items-center gap-1">
              <Dumbbell size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_WORKOUT_PLAN')}</span>
            </p>
            <p className="text-sm font-semibold text-text-primary mt-1 truncate">
              {member.assignedWorkout?.name ??
                (member.assignedWorkoutId ? t('TEXT_PLAN_NUMBER', { id: member.assignedWorkoutId }) : t('TEXT_NOT_ASSIGNED'))}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-input p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary flex items-center gap-1">
              <HeartPulse size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
              <span>{t('TEXT_EMERGENCY_BLOOD_LABEL')}</span>
            </p>
            <p className="text-sm font-semibold text-text-primary mt-1 truncate">
              {displayValue(member.bloodGroup)} · {displayValue(member.emergencyContact)}
            </p>
          </div>
        </div>
        {member.address && (
          <div className="mt-3 rounded-xl border border-border bg-input p-3 flex items-center gap-2 text-xs text-text-secondary">
            <User size={18} strokeWidth={2} className="text-info-text shrink-0" aria-hidden="true" />
            <span className="font-semibold text-text-primary">{t('TEXT_ADDRESS')}:</span>
            <span className="truncate">{member.address}</span>
          </div>
        )}
      </div>
    </>
  );
}
