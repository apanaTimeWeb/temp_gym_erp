// RESPONSIBILITY: Composes account security settings and password controls; validation and persistence stay in hooks.
"use client";
import { useState } from 'react';
import Link from 'next/link';
import { Mail, ShieldAlert, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTrainerAccountSecurityProfileLogic } from '../hooks/useTrainerAccountSecurityProfileLogic';
import TrainerAccountSecuritySecurityView, { type TrainerAccountSecurityPasswordVisibility } from './TrainerAccountSecurityProfileSecurityView';

export default function TrainerAccountSecurityMain() {
  const t = useTranslations('TRAINER_ACCOUNT_SECURITY');
  const model = useTrainerAccountSecurityProfileLogic();
  const [visibility, setVisibility] = useState<TrainerAccountSecurityPasswordVisibility>({
    current: false,
    next: false,
    confirm: false,
  });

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
        <div className="rounded-2xl border border-danger/30 bg-danger-bg p-6 text-danger">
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
      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/35 bg-card dark:bg-gradient-to-br dark:from-[#0C2722] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#4ADE80] via-[#10B981] to-[#22D3EE]" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="h-14 w-14 shrink-0 rounded-2xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shadow-sm">
              <ShieldCheck size={26} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                  Account Protection
                </span>
                {model.isDirty ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                    <ShieldAlert size={11} aria-hidden="true" />
                    Password edits pending
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                    Credentials protected
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary">
                {t('TEXT_SECURITY')}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-secondary">
                {model.user.name && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                    <UserCircle2 size={14} className="text-emerald-500 shrink-0" aria-hidden="true" />
                    {model.user.name}
                  </span>
                )}
                {model.user.email && (
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Mail size={14} className="text-sky-500 shrink-0" aria-hidden="true" />
                    {model.user.email}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/frontend_trainer/trainer_account/account_personal_profile"
              className="h-11 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-input hover:bg-surface-hover px-4 text-sm font-semibold text-text-primary transition-colors"
            >
              <UserCircle2 size={16} aria-hidden="true" />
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
