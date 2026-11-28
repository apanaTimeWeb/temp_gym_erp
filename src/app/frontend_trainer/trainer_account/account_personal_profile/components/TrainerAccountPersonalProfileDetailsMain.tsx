'use client';
// RESPONSIBILITY: Canonical Personal Profile screen; Security is an independent sibling route.
import Link from 'next/link';
import { Award, Calendar, CheckCircle2, Mail, Phone, ShieldCheck, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTrainerInfrastructureUnsavedChangesGuard } from '@/app/frontend_trainer/trainer_account/account_personal_profile/hooks/TrainerAccountPersonalProfileuseTrainerInfrastructureUnsavedChangesGuard';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileTrainerInfrastructureSkeletonBlock';
import { TRAINER_PROFILE_PAGE_SECURITY } from '@/app/frontend_trainer/trainer_account/account_personal_profile/config/trainer_account_personal_profile.url_config';
import TrainerProfilePersonalView from './TrainerAccountPersonalProfileProfilePersonalView';
import { useTrainerAccountPersonalProfileDetails } from '../hooks/useTrainerAccountPersonalProfileDetails';

export default function TrainerAccountPersonalProfileDetailsMain() {
  const t = useTranslations('TRAINER_PROFILE');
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
        <div className="rounded-2xl border border-danger/30 bg-danger-bg p-6 text-danger">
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

  return (
    <main data-testid="trainer-canonical-account_personal_profile" className="min-h-full pb-10 space-y-6 p-4 text-text-primary sm:p-6">
      <div className="relative overflow-hidden rounded-2xl border border-cyan-500/35 bg-card dark:bg-gradient-to-br dark:from-[#0E2438] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#22D3EE] via-[#38BDF8] to-[#10B981]" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="h-16 w-16 shrink-0 rounded-2xl border border-cyan-400/40 bg-gradient-to-br from-cyan-500/25 via-sky-500/20 to-blue-600/25 flex items-center justify-center text-2xl font-extrabold text-cyan-600 dark:text-cyan-200 shadow-sm">
              {initials}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/35 bg-cyan-500/12 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-300">
                  <Sparkles size={11} aria-hidden="true" />
                  {user.role || 'Personal Trainer'}
                </span>
                {model.isDirty ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                    Unsaved changes
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                    <CheckCircle2 size={11} aria-hidden="true" />
                    Profile synced
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary truncate">
                {user.name || t('TEXT_PERSONAL_INFORMATION')}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-secondary">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Mail size={14} className="text-sky-500 shrink-0" aria-hidden="true" />
                  {user.email}
                </span>
                {user.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={14} className="text-emerald-500 shrink-0" aria-hidden="true" />
                    {user.phone}
                  </span>
                )}
                {user.joinedAt && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={14} className="text-amber-500 shrink-0" aria-hidden="true" />
                    Joined {user.joinedAt}
                  </span>
                )}
                {typeof user.experienceYears === 'number' && user.experienceYears > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <Award size={14} className="text-violet-500 shrink-0" aria-hidden="true" />
                    {user.experienceYears} yrs experience
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href={TRAINER_PROFILE_PAGE_SECURITY}
              className="h-11 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-sky-500/35 bg-sky-500/12 hover:bg-sky-500/22 px-4 text-sm font-semibold text-sky-600 dark:text-sky-300 transition-colors"
            >
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Account &amp; Security</span>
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
