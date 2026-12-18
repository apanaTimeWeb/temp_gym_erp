// RESPONSIBILITY: Composes account security settings and password controls; validation and persistence stay in hooks.
"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Mail, ShieldAlert, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import { TRAINER_ACCOUNT_SECURITY_ROUTES } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';
import { useTrainerAccountSecurityProfileLogic } from '@/app/frontend_trainer/trainer_account/account_security/hooks/useTrainerAccountSecurityProfileLogic';
import TrainerAccountSecuritySecurityView from '@/app/frontend_trainer/trainer_account/account_security/components/TrainerAccountSecurityProfileSecurityView';
import type { TrainerAccountSecurityPasswordVisibility } from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountAccountSecurityAuxiliaryTypes';

export default function TrainerAccountSecurityMain() {
  const t = useTranslations('TRAINER_ACCOUNT_SECURITY');
  const model = useTrainerAccountSecurityProfileLogic();
  const [visibility, setVisibility] = useState<TrainerAccountSecurityPasswordVisibility>({
    current: false,
    next: false,
    confirm: false,
  });

  // Effect contract: warn before unloading if unsubmitted password form edits are present.
  useEffect(() => {
    if (!model.isDirty) return undefined;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [model.isDirty]);

  if (model.isPending) {
    return (
      <div role="status" className="space-y-6 p-4 sm:p-6">
        <div className="h-32 motion-safe:animate-pulse bg-skeleton-base rounded-2xl border border-border" />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-4 h-72 motion-safe:animate-pulse bg-skeleton-base rounded-2xl border border-border" />
          <div className="xl:col-span-8 h-80 motion-safe:animate-pulse bg-skeleton-base rounded-2xl border border-border" />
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
            className="mt-3 h-11 min-h-11 inline-flex items-center justify-center rounded-xl bg-danger px-4 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            onClick={() => void model.refetchProfile()}
          >
            {t('TEXT_RETRY')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-full pb-10 space-y-6 p-4 sm:p-6 text-text-primary">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-success" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="h-14 w-14 shrink-0 rounded-2xl border border-border bg-success-bg text-success-text flex items-center justify-center shadow-card">
              <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-success-bg px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-success-text">
                  {t('TEXT_ACCOUNT_PROTECTION')}
                </span>
                {model.isDirty ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-warning-bg px-2.5 py-0.5 text-xs font-semibold text-warning-text">
                    <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />
                    <span>{t('TEXT_PASSWORD_EDITS_PENDING')}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-info-bg px-2.5 py-0.5 text-xs font-semibold text-info-text">
                    {t('TEXT_CREDENTIALS_PROTECTED')}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary">
                {t('TEXT_SECURITY')}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-text-secondary">
                {model.user.name && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                    <UserCircle2 size={18} strokeWidth={2} className="text-success shrink-0" aria-hidden="true" />
                    <span>{displayValue(model.user.name)}</span>
                  </span>
                )}
                {model.user.email && (
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Mail size={18} strokeWidth={2} className="text-info shrink-0" aria-hidden="true" />
                    <span>{displayValue(model.user.email)}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href={TRAINER_ACCOUNT_SECURITY_ROUTES.PERSONAL_PROFILE}
              className="h-11 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-input hover:bg-surface-hover px-4 text-sm font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            >
              <UserCircle2 size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_PERSONAL_INFO')}</span>
            </Link>
          </div>
        </div>
      </div>

      <TrainerAccountSecuritySecurityView
        passwordForm={model.passwordForm}
        changePassword={model.changePassword}
        changePasswordPending={model.changePasswordPending}
        passwordVisibility={visibility}
        setPasswordVisibility={setVisibility}
        userEmail={model.user.email}
      />
    </main>
  );
}
