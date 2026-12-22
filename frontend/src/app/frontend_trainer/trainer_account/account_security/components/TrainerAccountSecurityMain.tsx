// RESPONSIBILITY: Composes account security settings and password controls; validation and persistence stay in hooks.
"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, ShieldAlert, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import { TRAINER_ACCOUNT_SECURITY_ROUTES } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';
import { useTrainerAccountSecurityProfileLogic } from '@/app/frontend_trainer/trainer_account/account_security/hooks/useTrainerAccountSecurityProfileLogic';
import TrainerAccountSecuritySectionErrorBoundary from '@/app/frontend_trainer/trainer_account/account_security/components/TrainerAccountSecuritySectionErrorBoundary';
import TrainerAccountSecuritySecurityView from '@/app/frontend_trainer/trainer_account/account_security/components/TrainerAccountSecurityProfileSecurityView';
import type { TrainerAccountSecurityPasswordVisibility } from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountAccountSecurityAuxiliaryTypes';

export default function TrainerAccountSecurityMain() {
  const t = useTranslations('TRAINER_ACCOUNT_SECURITY');
  const tInfra = useTranslations('TRAINER_INFRASTRUCTURE');
  const router = useRouter();
  const model = useTrainerAccountSecurityProfileLogic();
  const [visibility, setVisibility] = useState<TrainerAccountSecurityPasswordVisibility>({
    current: false,
    next: false,
    confirm: false,
  });
  const [pendingLeavePath, setPendingLeavePath] = useState<string | null>(null);
  const stayButtonRef = useRef<HTMLButtonElement | null>(null);
  const leaveTriggerRef = useRef<HTMLElement | null>(null);

  const handleCloseLeaveDialog = useCallback(() => {
    setPendingLeavePath(null);
    const trigger = leaveTriggerRef.current;
    leaveTriggerRef.current = null;
    if (trigger && typeof trigger.focus === 'function') {
      requestAnimationFrame(() => trigger.focus());
    }
  }, []);

  // Effect contract: protect dirty 3-field password drafts across browser unload AND in-app link clicks (Rule 79).
  useEffect(() => {
    if (!model.isDirty) return undefined;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const handleAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(anchor instanceof HTMLAnchorElement) || anchor.download || (anchor.target && anchor.target !== '_self')) return;
      if (anchor.origin !== window.location.origin || anchor.href === window.location.href) return;
      event.preventDefault();
      event.stopPropagation();
      leaveTriggerRef.current = anchor;
      const target = new URL(anchor.href);
      setPendingLeavePath(`${target.pathname}${target.search}${target.hash}`);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleAnchorClick, true);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleAnchorClick, true);
    };
  }, [model.isDirty]);

  // Effect contract: focus Stay button and support Escape dismissal when unsaved-changes dialog opens.
  useEffect(() => {
    if (!pendingLeavePath) return undefined;
    stayButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleCloseLeaveDialog();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleCloseLeaveDialog, pendingLeavePath]);

  const handleConfirmLeave = () => {
    if (!pendingLeavePath) return;
    const nextPath = pendingLeavePath;
    setPendingLeavePath(null);
    leaveTriggerRef.current = null;
    model.passwordForm.reset();
    router.push(nextPath);
  };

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
                    <UserCircle2 size={18} strokeWidth={2} className="text-success-text shrink-0" aria-hidden="true" />
                    <span>{displayValue(model.user.name)}</span>
                  </span>
                )}
                {model.user.email && (
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Mail size={18} strokeWidth={2} className="text-info-text shrink-0" aria-hidden="true" />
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

      <TrainerAccountSecuritySectionErrorBoundary
        sectionName="password"
        route={TRAINER_ACCOUNT_SECURITY_ROUTES.LIST}
      >
        <TrainerAccountSecuritySecurityView
          passwordForm={model.passwordForm}
          changePassword={model.changePassword}
          changePasswordPending={model.changePasswordPending}
          passwordVisibility={visibility}
          setPasswordVisibility={setVisibility}
          userEmail={model.user.email}
        />
      </TrainerAccountSecuritySectionErrorBoundary>

      {pendingLeavePath && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="security-unsaved-title"
          aria-describedby="security-unsaved-description"
          data-testid="trainer_account_security-unsaved-dialog"
          onClick={(event) => {
            if (event.target === event.currentTarget) handleCloseLeaveDialog();
          }}
          className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4">
            <h2 id="security-unsaved-title" className="text-section-title font-bold text-text-primary">
              {tInfra('TEXT_UNSAVED_CHANGES_TITLE')}
            </h2>
            <p id="security-unsaved-description" className="text-sm text-text-secondary">
              {tInfra('TEXT_UNSAVED_CHANGES_MESSAGE')}
            </p>
            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                ref={stayButtonRef}
                type="button"
                onClick={handleCloseLeaveDialog}
                className="min-h-11 inline-flex items-center justify-center rounded-xl border border-border bg-input px-4 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {tInfra('TEXT_STAY')}
              </button>
              <button
                type="button"
                onClick={handleConfirmLeave}
                className="min-h-11 inline-flex items-center justify-center rounded-xl bg-danger px-4 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {tInfra('TEXT_LEAVE')}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
