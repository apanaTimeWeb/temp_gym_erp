'use client';
// RESPONSIBILITY: Canonical Personal Profile screen; Security is an independent sibling route.
import Link from 'next/link';
import { Award, Calendar, CheckCircle2, Mail, Phone, ShieldCheck, Sparkles } from 'lucide-react';
import { format, isValid, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';
import { useLocale, useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import { useTrainerInfrastructureUnsavedChangesGuard } from '@/app/frontend_trainer/trainer_account/account_personal_profile/hooks/TrainerAccountPersonalProfileuseTrainerInfrastructureUnsavedChangesGuard';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileTrainerInfrastructureSkeletonBlock';
import { TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES } from '@/app/frontend_trainer/trainer_account/account_personal_profile/config/trainer_account_personal_profile.url_config';
import TrainerProfilePersonalView from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileProfilePersonalView';
import { useTrainerAccountPersonalProfileDetails } from '@/app/frontend_trainer/trainer_account/account_personal_profile/hooks/useTrainerAccountPersonalProfileDetails';

export default function TrainerAccountPersonalProfileDetailsMain() {
  const t = useTranslations('TRAINER_PROFILE');
  const locale = useLocale();
  const model = useTrainerAccountPersonalProfileDetails();
  useTrainerInfrastructureUnsavedChangesGuard(model.isDirty);

  if (model.isPending) {
    return (
      <div role="status" className="space-y-6 p-4 sm:p-6">
        <TrainerInfrastructureSkeletonBlock className="h-36 rounded-2xl border border-border" />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <TrainerInfrastructureSkeletonBlock className="xl:col-span-4 h-72 rounded-2xl border border-border" />
          <TrainerInfrastructureSkeletonBlock className="xl:col-span-8 h-96 rounded-2xl border border-border" />
        </div>
      </div>
    );
  }

  if (model.isError || !model.user) {
    return (
      <div role="alert" className="p-4 sm:p-6">
        <div className="rounded-2xl border border-danger bg-danger-bg p-6 text-danger-text">
          <p className="font-semibold">{t('TEXT_UNABLE_TO_LOAD_YOUR_PROFILE')}</p>
          <button
            type="button"
            onClick={() => void model.refetchProfile()}
            className="mt-3 h-11 min-h-11 inline-flex items-center justify-center rounded-xl bg-danger px-4 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('TEXT_RETRY')}
          </button>
        </div>
      </div>
    );
  }

  const user = model.user;
  const initials =
    user.avatarInitial?.trim() ||
    user.name
      ?.split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') ||
    'TR';
  const parsedJoined = user.joinedAt ? parseISO(user.joinedAt) : null;
  const dateLocale = locale.toLowerCase().startsWith('hi') ? hi : enUS;
  const formattedJoinedDate = parsedJoined && isValid(parsedJoined)
    ? format(parsedJoined, 'PP', { locale: dateLocale })
    : displayValue(user.joinedAt);

  return (
    <main data-testid="trainer-canonical-account_personal_profile" className="min-h-full pb-10 space-y-6 p-4 text-text-primary sm:p-6">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="h-16 w-16 shrink-0 rounded-2xl border border-border bg-primary-subtle flex items-center justify-center text-2xl font-extrabold text-primary-text shadow-card">
              {initials}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-info-bg px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-info-text">
                  <Sparkles size={14} strokeWidth={2} aria-hidden="true" />
                  <span>{user.role || t('TEXT_DEFAULT_ROLE')}</span>
                </span>
                {model.isDirty ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-warning-bg px-2.5 py-0.5 text-xs font-semibold text-warning-text">
                    <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
                    <span>{t('TEXT_UNSAVED_CHANGES_BADGE')}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                    <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                    <span>{t('TEXT_PROFILE_SYNCED_BADGE')}</span>
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary truncate">
                {user.name || t('TEXT_PERSONAL_INFORMATION')}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-text-secondary">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Mail size={18} strokeWidth={2} className="text-info-text shrink-0" aria-hidden="true" />
                  <span>{displayValue(user.email)}</span>
                </span>
                {user.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={18} strokeWidth={2} className="text-success-text shrink-0" aria-hidden="true" />
                    <span>{displayValue(user.phone)}</span>
                  </span>
                )}
                {user.joinedAt && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={18} strokeWidth={2} className="text-warning-text shrink-0" aria-hidden="true" />
                    <span>{t('TEXT_JOINED_DATE', { date: formattedJoinedDate })}</span>
                  </span>
                )}
                {typeof user.experienceYears === 'number' && user.experienceYears > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <Award size={18} strokeWidth={2} className="text-chart-secondary shrink-0" aria-hidden="true" />
                    <span>{t('TEXT_YEARS_EXPERIENCE', { years: user.experienceYears })}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href={TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES.SECURITY}
              className="h-11 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-info-bg hover:bg-surface-hover px-4 text-sm font-semibold text-info-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            >
              <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_ACCOUNT_AND_SECURITY')}</span>
            </Link>
          </div>
        </div>
      </div>

      <TrainerProfilePersonalView
        profileForm={model.profileForm}
        user={model.user}
        saveProfile={model.saveProfile}
        saveProfilePending={model.saveProfilePending}
      />
    </main>
  );
}
