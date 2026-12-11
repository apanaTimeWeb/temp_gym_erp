"use client";
import type { TrainerAccountSecuritySecurityViewProps } from '../types/TrainerAccountAccountSecurityAuxiliaryTypes';
// RESPONSIBILITY: Security/password form view for the Trainer Profile feature.
import { useTranslations } from 'next-intl';
import { useWatch } from 'react-hook-form';
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock, Mail, RotateCcw, ShieldCheck } from 'lucide-react';

import { TRAINER_ACCOUNT_SECURITY_PASSWORD_FIELDS } from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityProfileConstants';

export default function TrainerAccountSecuritySecurityView({
  passwordForm,
  changePassword,
  changePasswordPending,
  passwordVisibility,
  setPasswordVisibility,
  userEmail,
}: TrainerAccountSecuritySecurityViewProps) {
  const t = useTranslations('TRAINER_ACCOUNT_SECURITY');

  const newPassword = useWatch({ control: passwordForm.control, name: 'newPassword' }) ?? '';
  const confirmPassword = useWatch({ control: passwordForm.control, name: 'confirmPassword' }) ?? '';

  const checks = [
    { label: 'At least 8 characters', met: newPassword.length >= 8 },
    { label: 'Uppercase & lowercase letters', met: /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword) },
    { label: 'Includes a number (0–9)', met: /\d/.test(newPassword) },
    { label: 'Includes a symbol (!@#$...)', met: /[^A-Za-z0-9]/.test(newPassword) },
    { label: 'Matches confirmation password', met: newPassword.length >= 8 && newPassword === confirmPassword },
  ];

  const metCount = checks.filter((c) => c.met).length;
  const strengthLabel =
    newPassword.length === 0
      ? 'Not entered'
      : metCount <= 2
        ? 'Weak'
        : metCount <= 3
          ? 'Fair'
          : metCount === 4
            ? 'Good'
            : 'Strong';
  const strengthColor =
    newPassword.length === 0
      ? 'bg-slate-400/40'
      : metCount <= 2
        ? 'bg-rose-500'
        : metCount <= 3
          ? 'bg-amber-500'
          : metCount === 4
            ? 'bg-sky-500'
            : 'bg-emerald-500';
  const strengthPct = newPassword.length === 0 ? 0 : Math.max(20, Math.round((metCount / checks.length) * 100));

  const currentField = TRAINER_ACCOUNT_SECURITY_PASSWORD_FIELDS[0];
  const nextField = TRAINER_ACCOUNT_SECURITY_PASSWORD_FIELDS[1];
  const confirmField = TRAINER_ACCOUNT_SECURITY_PASSWORD_FIELDS[2];

  const renderPasswordInput = (field: (typeof TRAINER_ACCOUNT_SECURITY_PASSWORD_FIELDS)[number]) => {
    const visible = passwordVisibility[field.key];
    const error = passwordForm.formState.errors[field.name];
    return (
      <div key={field.name}>
        <label htmlFor={`trainer-${field.name}`} className="block text-sm font-medium text-secondary mb-1.5">
          {t(field.labelKey)}
        </label>
        <div className="relative">
          <input
            id={`trainer-${field.name}`}
            type={visible ? 'text' : 'password'}
            autoComplete={field.key === 'current' ? 'current-password' : 'new-password'}
            {...passwordForm.register(field.name)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `trainer-profile-${field.key}-error` : undefined}
            className="h-11 min-h-11 w-full ps-4 pe-12 bg-input border border-border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid={`trainer_profile-profile-password-${field.key}`}
          />
          <button
            type="button"
            aria-label={visible ? t('TEXT_HIDE_PASSWORD') : t('TEXT_SHOW_PASSWORD')}
            onClick={() => setPasswordVisibility((current) => ({ ...current, [field.key]: !current[field.key] }))}
            className="min-w-11 min-h-11 h-11 w-11 absolute end-0 top-0 inline-flex items-center justify-center rounded-e-xl text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer transition-colors"
            data-testid={`trainer_profile-profile-password-visibility-${field.key}`}
          >
            {visible ? <EyeOff size={17} strokeWidth={2} aria-hidden="true" /> : <Eye size={17} strokeWidth={2} aria-hidden="true" />}
          </button>
        </div>
        {error && (
          <p className="text-xs text-danger mt-1.5" id={`trainer-profile-${field.key}-error`} data-testid={`trainer_profile-main-${field.key}-error`}>
            {t(error.message ?? 'TEXT_VALIDATION_ERROR')}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Rail: Live Password Strength & Account Posture */}
      <aside className="xl:col-span-4 space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-secondary">Password Strength</p>
              <p className="text-lg font-extrabold text-text-primary mt-0.5">{strengthLabel}</p>
            </div>
            <span className="rounded-full border border-border bg-input px-2.5 py-1 text-xs font-semibold text-secondary tabular-nums">
              {metCount}/{checks.length} checks
            </span>
          </div>

          <div className="h-2 w-full rounded-full bg-input overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${strengthColor}`}
              style={{ width: `${strengthPct}%` }}
            />
          </div>

          <div className="space-y-2 pt-1">
            {checks.map((check) => (
              <div
                key={check.label}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-input/50 px-3 py-2 text-xs"
              >
                <span className={check.met ? 'text-text-primary font-medium' : 'text-secondary'}>
                  {check.label}
                </span>
                {check.met ? (
                  <CheckCircle2 size={15} className="text-emerald-500 shrink-0" aria-hidden="true" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-slate-400/50 shrink-0" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-3">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-500" aria-hidden="true" />
            Security Posture
          </h2>
          {userEmail && (
            <div className="rounded-xl border border-border bg-input/60 p-3 flex items-center gap-2.5">
              <Mail size={15} className="text-sky-500 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-secondary">Sign-in Email</p>
                <p className="text-xs font-medium text-text-primary truncate">{userEmail}</p>
              </div>
            </div>
          )}
          <p className="text-xs text-secondary leading-relaxed">
            Updating your password immediately protects your client rosters, attendance logs, and payout records. Use a strong passphrase that isn&apos;t reused elsewhere.
          </p>
        </section>
      </aside>

      {/* Right Column: Password Change Card */}
      <form
        onSubmit={passwordForm.handleSubmit((values) => changePassword(values))}
        className="xl:col-span-8 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-6"
        data-testid="trainer_profile-trainerprofilemain-form_9"
      >
        <div className="flex items-start gap-3 border-b border-border pb-4">
          <div className="h-10 w-10 rounded-xl border border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <KeyRound size={20} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-text-primary">{t('TEXT_CHANGE_PASSWORD')}</h2>
            <p className="text-xs text-secondary mt-0.5">
              Verify your current password and choose a new password with at least 8 characters.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {renderPasswordInput(currentField)}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderPasswordInput(nextField)}
            {renderPasswordInput(confirmField)}
          </div>
        </div>

        <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-secondary">
            {passwordForm.formState.isDirty
              ? 'Ready to update your account password.'
              : 'Enter your current and new password to update.'}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => passwordForm.reset()}
              disabled={!passwordForm.formState.isDirty || changePasswordPending}
              className="h-11 min-h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-border bg-input hover:bg-surface-hover text-sm font-semibold text-secondary hover:text-text-primary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer transition-colors"
            >
              <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="submit"
              disabled={changePasswordPending}
              className="h-11 min-h-11 min-w-40 inline-flex items-center justify-center gap-2 px-5 bg-primary text-on-primary text-sm font-semibold rounded-xl hover:opacity-95 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer transition-all"
              data-testid="trainer_profile-main-password_submit"
            >
              {changePasswordPending ? (
                <>
                  <Loader2 size={17} className="motion-safe:animate-spin" strokeWidth={2} aria-hidden="true" />
                  <span>{t('TEXT_UPDATING')}</span>
                </>
              ) : (
                <>
                  <Lock size={17} strokeWidth={2} aria-hidden="true" />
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

export type { TrainerAccountSecurityPasswordVisibility, TrainerAccountSecuritySecurityViewProps } from '../types/TrainerAccountAccountSecurityAuxiliaryTypes';
