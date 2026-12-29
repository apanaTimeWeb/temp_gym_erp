"use client";
// RESPONSIBILITY: Security/password form view for the Trainer Security feature.
import { useTranslations } from 'next-intl';
import { useWatch } from 'react-hook-form';
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock, Mail, RotateCcw, ShieldCheck } from 'lucide-react';
import { TRAINER_ACCOUNT_SECURITY_PASSWORD_FIELDS } from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityProfileConstants';
import type { TrainerAccountSecuritySecurityViewProps } from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountAccountSecurityAuxiliaryTypes';
import type { TrainerAccountSecurityTrainerPasswordFormValues } from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountSecurityProfileTypes';

export default function TrainerAccountSecuritySecurityView({
  passwordForm,
  changePassword,
  changePasswordPending,
  passwordVisibility,
  setPasswordVisibility,
  userEmail,
  mfaEnabled,
  accountActive,
  activeSessionCount,
}: TrainerAccountSecuritySecurityViewProps) {
  const t = useTranslations('TRAINER_ACCOUNT_SECURITY');

  const newPassword = useWatch({ control: passwordForm.control, name: 'newPassword' }) ?? '';
  const confirmPassword = useWatch({ control: passwordForm.control, name: 'confirmPassword' }) ?? '';

  const checks = [
    { key: 'length', label: t('TEXT_CHECK_MIN_LENGTH'), met: newPassword.length >= 8 },
    { key: 'case', label: t('TEXT_CHECK_UPPER_LOWER'), met: /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword) },
    { key: 'number', label: t('TEXT_CHECK_NUMBER'), met: /\d/.test(newPassword) },
    { key: 'symbol', label: t('TEXT_CHECK_SYMBOL'), met: /[^A-Za-z0-9]/.test(newPassword) },
    { key: 'match', label: t('TEXT_CHECK_MATCH'), met: newPassword.length >= 8 && newPassword === confirmPassword },
  ];

  const metCount = checks.filter((c) => c.met).length;
  const strengthLabel =
    newPassword.length === 0
      ? t('TEXT_STRENGTH_NOT_ENTERED')
      : metCount <= 2
        ? t('TEXT_STRENGTH_WEAK')
        : metCount <= 3
          ? t('TEXT_STRENGTH_FAIR')
          : metCount === 4
            ? t('TEXT_STRENGTH_GOOD')
            : t('TEXT_STRENGTH_STRONG');
  const strengthColor =
    newPassword.length === 0
      ? 'text-border'
      : metCount <= 2
        ? 'text-danger-text'
        : metCount <= 3
          ? 'text-warning-text'
          : metCount === 4
            ? 'text-info-text'
            : 'text-success-text';
  const strengthPct = newPassword.length === 0 ? 0 : Math.max(20, Math.round((metCount / checks.length) * 100));

  const currentField = TRAINER_ACCOUNT_SECURITY_PASSWORD_FIELDS[0];
  const nextField = TRAINER_ACCOUNT_SECURITY_PASSWORD_FIELDS[1];
  const confirmField = TRAINER_ACCOUNT_SECURITY_PASSWORD_FIELDS[2];

  const handleInvalidSubmit = (formErrors: Record<string, unknown>) => {
    const firstInvalid = Object.keys(formErrors)[0] as keyof TrainerAccountSecurityTrainerPasswordFormValues | undefined;
    if (!firstInvalid) return;
    passwordForm.setFocus(firstInvalid);
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (active instanceof HTMLElement && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const renderPasswordInput = (field: (typeof TRAINER_ACCOUNT_SECURITY_PASSWORD_FIELDS)[number]) => {
    const visible = passwordVisibility[field.key];
    const error = passwordForm.formState.errors[field.name];
    return (
      <div key={field.name}>
        <label htmlFor={`trainer-${field.name}`} className="block text-sm font-medium text-text-secondary mb-1.5">
          {t(field.labelKey)}
        </label>
        <div className="relative">
          <input
            id={`trainer-${field.name}`}
            type={visible ? 'text' : 'password'}
            maxLength={128}
            autoComplete={field.key === 'current' ? 'current-password' : 'new-password'}
            {...passwordForm.register(field.name)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `trainer-profile-${field.key}-error` : undefined}
            className={`h-11 min-h-11 w-full ps-4 pe-12 bg-input border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              error ? 'border-danger' : 'border-border-input'
            }`}
            data-testid={`trainer_profile-profile-password-${field.key}`}
          />
          <button
            type="button"
            aria-label={visible ? t('TEXT_HIDE_PASSWORD') : t('TEXT_SHOW_PASSWORD')}
            aria-pressed={visible}
            aria-controls={`trainer-${field.name}`}
            onClick={() => setPasswordVisibility((current) => ({ ...current, [field.key]: !current[field.key] }))}
            className="min-w-11 min-h-11 h-11 w-11 absolute end-0 top-0 inline-flex items-center justify-center rounded-e-xl text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
            data-testid={`trainer_profile-profile-password-visibility-${field.key}`}
          >
            {visible ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
          </button>
        </div>
        {error && (
          <p className="text-xs text-danger-text mt-1.5" id={`trainer-profile-${field.key}-error`} data-testid={`trainer_profile-main-${field.key}-error`}>
            {t(error.message ?? 'TEXT_VALIDATION_ERROR')}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <aside className="xl:col-span-4 space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">{t('TEXT_PASSWORD_STRENGTH')}</p>
              <p className="text-lg font-extrabold text-text-primary mt-0.5">{strengthLabel}</p>
            </div>
            <span className="rounded-full border border-border bg-input px-2.5 py-1 text-xs font-semibold text-text-secondary tabular-nums">
              {t('TEXT_CHECKS_COUNT', { met: metCount, total: checks.length })}
            </span>
          </div>

          <div
            className="h-2 w-full rounded-full bg-input overflow-hidden"
            role="progressbar"
            aria-label={t('TEXT_PASSWORD_STRENGTH')}
            aria-valuenow={strengthPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <svg viewBox="0 0 100 1" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
              <rect width={strengthPct} height="1" fill="currentColor" className={strengthColor} />
            </svg>
          </div>

          <div className="space-y-2 pt-1">
            {checks.map((check) => (
              <div
                key={check.key}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-highlight px-3 py-2 text-xs"
              >
                <span className={check.met ? 'text-text-primary font-medium' : 'text-text-secondary'}>
                  {check.label}
                </span>
                {check.met ? (
                  <CheckCircle2 size={18} strokeWidth={2} className="text-success-text shrink-0" aria-hidden="true" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-border shrink-0" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-3">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <ShieldCheck size={18} strokeWidth={2} className="text-success-text shrink-0" aria-hidden="true" />
            <span>{t('TEXT_SECURITY_POSTURE')}</span>
          </h2>
          {userEmail && (
            <div className="rounded-xl border border-border bg-surface-highlight p-3 flex items-center gap-2.5">
              <Mail size={18} strokeWidth={2} className="text-info-text shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{t('TEXT_SIGN_IN_EMAIL')}</p>
                <p className="text-xs font-medium text-text-primary truncate">{userEmail}</p>
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-border bg-surface-highlight p-2.5">
              <p className="text-xs text-text-secondary">{t('TEXT_MFA_STATUS')}</p>
              <p className={`text-xs font-semibold mt-0.5 ${mfaEnabled ? 'text-success-text' : 'text-warning-text'}`}>
                {mfaEnabled ? t('TEXT_ENABLED') : t('TEXT_DISABLED')}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface-highlight p-2.5">
              <p className="text-xs text-text-secondary">{t('TEXT_ACTIVE_SESSIONS')}</p>
              <p className="text-xs font-semibold text-text-primary mt-0.5 tabular-nums">
                {typeof activeSessionCount === 'number' ? activeSessionCount : 0}
              </p>
            </div>
          </div>
          {typeof accountActive === 'boolean' && (
            <p className={`text-xs font-medium ${accountActive ? 'text-success-text' : 'text-danger-text'}`}>
              {accountActive ? t('TEXT_ACCOUNT_ACTIVE') : t('TEXT_ACCOUNT_INACTIVE')}
            </p>
          )}
          <p className="text-xs text-text-secondary leading-relaxed">{t('TEXT_SECURITY_POSTURE_HINT')}</p>
        </section>
      </aside>

      <form
        noValidate
        onSubmit={passwordForm.handleSubmit(
          (values) => {
            void changePassword(values).catch(() => undefined);
          },
          handleInvalidSubmit,
        )}
        className="xl:col-span-8 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-6"
        data-testid="trainer_profile-trainerprofilemain-form_9"
      >
        <div className="flex items-start gap-3 border-b border-border pb-4">
          <div className="h-10 w-10 rounded-xl border border-border bg-success-bg text-success-text flex items-center justify-center shrink-0">
            <KeyRound size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-text-primary">{t('TEXT_CHANGE_PASSWORD')}</h2>
            <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_CHANGE_PASSWORD_SUBTITLE')}</p>
          </div>
        </div>

        <div className="space-y-4">
          {renderPasswordInput(currentField)}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderPasswordInput(nextField)}
            {renderPasswordInput(confirmField)}
          </div>
        </div>

        {passwordForm.formState.errors.root?.message && (
          <div role="alert" className="rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm font-medium text-danger-text">
            {passwordForm.formState.errors.root.message}
          </div>
        )}

        <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-text-secondary">
            {passwordForm.formState.isDirty
              ? t('TEXT_PASSWORD_ACTION_READY')
              : t('TEXT_PASSWORD_ACTION_IDLE')}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => passwordForm.reset()}
              disabled={!passwordForm.formState.isDirty || changePasswordPending}
              className="h-11 min-h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-border bg-input hover:bg-surface-hover text-sm font-semibold text-text-secondary hover:text-text-primary disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
            >
              <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_RESET')}</span>
            </button>
            <button
              type="submit"
              disabled={changePasswordPending}
              className="h-11 min-h-11 min-w-40 inline-flex items-center justify-center gap-2 px-5 bg-primary hover:bg-primary-hover text-on-primary text-sm font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
              data-testid="trainer_profile-main-password_submit"
            >
              {changePasswordPending ? (
                <>
                  <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" strokeWidth={2} aria-hidden="true" />
                  <span>{t('TEXT_UPDATING')}</span>
                </>
              ) : (
                <>
                  <Lock size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{t('TEXT_UPDATE_PASSWORD')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
