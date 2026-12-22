// RESPONSIBILITY: Pure view form for updating Superadmin personal profile fields; delegates form state and validation to useSuperadminAccountProfileOverviewPersonalForm.
'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  LANGUAGE_OPTIONS,
  TIMEZONE_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/constants/superadmin_account_profile_overview.constants';
import { useSuperadminAccountProfileOverviewPersonalForm } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewPersonalForm';

import type { SuperadminAccountProfilePersonalFormProps } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview_personal_form.types';

/**
 * @description Renders personal profile inputs (name, read-only email, phone, timezone, language) with WCAG 2.2 AA validation semantics.
 * @dependencies Uses useSuperadminAccountProfileOverviewPersonalForm and static UI option constants.
 * @edge-case Keeps Save clickable when fields are invalid so submit scrolls to and focuses the topmost invalid control; sanitizes phone input on change.
 */
export default function SuperadminAccountProfileOverviewPersonalForm({
  profile,
  isSaving,
  onSave,
}: SuperadminAccountProfilePersonalFormProps) {
  const t = useTranslations('superadmin_account_profile_overview');
  const { register, errors, isSubmitting, handleFormSubmit, sanitizePhoneValue } =
    useSuperadminAccountProfileOverviewPersonalForm({ profile, onSave });

  const isPending = isSaving || isSubmitting;
  const baseInputClass =
    'min-h-11 w-full px-4 py-2.5 bg-input border rounded-lg text-sm text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ease-in-out';

  const phoneField = register('phone');

  return (
    <form
      onSubmit={handleFormSubmit}
      className="space-y-5"
      noValidate
      data-testid="superadmin_account_profile-superadmin-profile-personal-form-superadminprofilepersonalform-form-submit-1"
    >
      {errors.root?.server?.message ? (
        <p role="alert" className="rounded-md border border-danger-text bg-danger-bg p-3 text-sm text-danger-text">
          {String(errors.root.server.message)}
        </p>
      ) : null}

      <div>
        <label
          htmlFor="superadmin_account_profile-full-name"
          className="block text-sm font-medium text-text-secondary mb-1.5"
        >
          {t('ui.full_name_1e99bf3')}{' '}
          <span className="text-danger-text" aria-hidden="true">
            {t('ui.text_3389dae3')}
          </span>
        </label>
        <input
          id="superadmin_account_profile-full-name"
          {...register('name')}
          type="text"
          maxLength={120}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'superadmin_account_profile-full-name-error' : undefined}
          className={`${baseInputClass} ${errors.name ? 'border-danger-text' : 'border-border-input'}`}
          data-testid="superadmin_account_profile-superadmin-profile-personal-form-personal-form-control-1"
        />
        {errors.name && (
          <p
            className="mt-1 text-xs text-danger-text"
            role="alert"
            id="superadmin_account_profile-full-name-error"
            data-testid="superadmin_account_profile-superadmin-profile-personal-form-personal-form-alert-1"
          >
            {errors.name.type === 'server'
              ? String(errors.name.message)
              : t(errors.name.message ? String(errors.name.message) : 'validation.invalid')}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="superadmin_account_profile-email"
          className="block text-sm font-medium text-text-secondary mb-1.5"
        >
          {t('ui.email_address_8576ed0')}
        </label>
        <input
          id="superadmin_account_profile-email"
          type="email"
          maxLength={254}
          value={profile.email}
          readOnly
          className={`${baseInputClass} border-dashed border-border-input cursor-default`}
          data-testid="superadmin_account_profile-superadmin-profile-personal-form-form-control-2-1"
        />
        <p className="mt-1 text-xs text-text-secondary">{t('ui.email_cannot_be_changed_from_this_panel_66751ce')}</p>
      </div>

      <div>
        <label
          htmlFor="superadmin_account_profile-phone"
          className="block text-sm font-medium text-text-secondary mb-1.5"
        >
          {t('ui.phone_number_40c5cbd')}{' '}
          <span className="text-danger-text" aria-hidden="true">
            {t('ui.text_3389dae3')}
          </span>
        </label>
        <input
          id="superadmin_account_profile-phone"
          {...phoneField}
          onChange={(event) => {
            event.target.value = sanitizePhoneValue(event.target.value);
            void phoneField.onChange(event);
          }}
          type="tel"
          maxLength={24}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? 'superadmin_account_profile-phone-error' : undefined}
          className={`${baseInputClass} ${errors.phone ? 'border-danger-text' : 'border-border-input'}`}
          data-testid="superadmin_account_profile-superadmin-profile-personal-form-form-control-3-1"
        />
        {errors.phone && (
          <p
            className="mt-1 text-xs text-danger-text"
            role="alert"
            id="superadmin_account_profile-phone-error"
            data-testid="superadmin_account_profile-superadmin-profile-personal-form-form-alert-2-1"
          >
            {errors.phone.type === 'server'
              ? String(errors.phone.message)
              : t(errors.phone.message ? String(errors.phone.message) : 'validation.invalid')}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="superadmin_account_profile-timezone"
          className="block text-sm font-medium text-text-secondary mb-1.5"
        >
          {t('ui.timezone_a1dbd22')}
        </label>
        <select
          id="superadmin_account_profile-timezone"
          {...register('timezone')}
          aria-invalid={Boolean(errors.timezone)}
          aria-describedby={
            errors.timezone
              ? 'superadmin_account_profile-timezone-error'
              : 'superadmin_account_profile-timezone-hint'
          }
          className={`${baseInputClass} ${errors.timezone ? 'border-danger-text' : 'border-border-input'}`}
          data-testid="superadmin_account_profile-superadmin-profile-personal-form-form-control-4-1"
        >
          {TIMEZONE_OPTIONS.map((tz) => (
            <option
              key={tz}
              value={tz}
              data-testid="superadmin_account_profile-superadmin-profile-personal-form-personal-form-action-1"
            >
              {tz}
            </option>
          ))}
        </select>
        {errors.timezone && (
          <p id="superadmin_account_profile-timezone-error" role="alert" className="mt-1 text-xs text-danger-text">
            {errors.timezone.type === 'server'
              ? String(errors.timezone.message)
              : t(errors.timezone.message ? String(errors.timezone.message) : 'validation.invalid')}
          </p>
        )}
        <p id="superadmin_account_profile-timezone-hint" className="mt-1 text-xs text-text-secondary">
          {t('ui.used_for_scheduling_and_date_display_across_the__1eec78e')}
        </p>
      </div>

      <div>
        <label
          htmlFor="superadmin_account_profile-language"
          className="block text-sm font-medium text-text-secondary mb-1.5"
        >
          {t('ui.language_96c8019')}
        </label>
        <select
          id="superadmin_account_profile-language"
          {...register('language')}
          aria-invalid={Boolean(errors.language)}
          aria-describedby={errors.language ? 'superadmin_account_profile-language-error' : undefined}
          className={`${baseInputClass} ${errors.language ? 'border-danger-text' : 'border-border-input'}`}
          data-testid="superadmin_account_profile-superadmin-profile-personal-form-form-control-5-1"
        >
          {LANGUAGE_OPTIONS.map((lang) => (
            <option
              key={lang.value}
              value={lang.value}
              data-testid="superadmin_account_profile-superadmin-profile-personal-form-personal-form-action-2"
            >
              {t(lang.labelKey)}
            </option>
          ))}
        </select>
        {errors.language && (
          <p id="superadmin_account_profile-language-error" role="alert" className="mt-1 text-xs text-danger-text">
            {errors.language.type === 'server'
              ? String(errors.language.message)
              : t(errors.language.message ? String(errors.language.message) : 'validation.invalid')}
          </p>
        )}
      </div>

      <div className="flex flex-wrap justify-end pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 min-w-36 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-semibold text-sm rounded-lg motion-safe:transition-colors motion-safe:duration-base disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
          data-testid="superadmin_account_profile-superadmin-profile-personal-form-personal-form-action1-1"
        >
          {isPending && <Loader2 size={18} className="motion-safe:animate-spin" strokeWidth={2} aria-hidden="true" />}
          {isPending ? t('ui.saving') : t('ui.save_changes_56e2258')}
        </button>
      </div>
    </form>
  );
}
