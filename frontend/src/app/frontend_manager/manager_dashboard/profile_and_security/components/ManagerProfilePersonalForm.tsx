// RESPONSIBILITY: Renders the personal profile details form tab within ManagerProfileAndSecurityMain; transport and form lifecycle live in owning hooks.
'use client';
import type { FormEventHandler } from 'react';

import { Loader2, Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';

import {
  PROFILE_NAME_MAX,
  PROFILE_PHONE_MAX,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/schemas/manager_profile_and_security_form_forms.schemas';
import type { ManagerProfileAndSecurityData } from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security.types';
import type { ManagerProfileAndSecurityFormValues } from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security_form.types';

const PERSONAL_VALIDATION_KEYS = new Set(['VAL_NAME_MIN', 'VAL_NAME_MAX', 'VAL_PHONE_MIN', 'VAL_PHONE_MAX']);

const INPUT_CLASS =
  'w-full min-h-11 px-4 py-2.5 bg-input border border-border rounded-lg text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page';

const READONLY_INPUT_CLASS =
  'w-full min-h-11 px-4 py-2.5 bg-input border border-dashed border-border rounded-lg text-text-secondary text-sm focus-visible:outline-none cursor-default';

const SUBMIT_BUTTON_CLASS =
  'min-h-11 min-w-32 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-on-primary font-semibold rounded-lg text-sm disabled:opacity-60 disabled:cursor-not-allowed hover:bg-primary-hover motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page';

export interface ManagerProfilePersonalFormProps {
  user: ManagerProfileAndSecurityData | null;
  profileForm: UseFormReturn<ManagerProfileAndSecurityFormValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
}

/** @description Personal information form panel for Manager profile updates. @dependencies react-hook-form, next-intl, module types. @edge-case Preserves read-only email/role fields and accessible inline validation messages. */
export function ManagerProfilePersonalForm({ user, profileForm, onSubmit }: ManagerProfilePersonalFormProps) {
  const t = useTranslations('MANAGER_PROFILE_AND_SECURITY');
  const { errors, isSubmitting } = profileForm.formState;

  return (
    <form
      role="tabpanel"
      id="manager-profile-tabpanel"
      aria-labelledby="manager-profile-tab-personal"
      tabIndex={0}
      noValidate
      data-testid="manager_profile-managerprofilemain-form-1"
      onSubmit={onSubmit}
      className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-card space-y-5"
    >
      {errors.root?.message && (
        <div role="alert" data-testid="manager_profile-personal-root-error" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
          {errors.root.message}
        </div>
      )}
      <div>
        <label htmlFor="manager-profile-name" className="block text-sm font-medium text-text-secondary mb-1.5">
          {t('COPY_FULL_NAME')}
        </label>
        <input
          data-testid="manager_profile-manager-profile-main-manager-profile-name"
          id="manager-profile-name"
          autoComplete="name"
          maxLength={PROFILE_NAME_MAX}
          {...profileForm.register('name')}
          className={INPUT_CLASS}
          aria-invalid={errors.name ? 'true' : undefined}
          aria-describedby={errors.name ? 'managerprofilemain-name-error' : undefined}
        />
        {errors.name && (
          <p id="managerprofilemain-name-error" role="alert" className="text-xs text-danger-text mt-1">
            {errors.name.message && PERSONAL_VALIDATION_KEYS.has(errors.name.message)
              ? t(errors.name.message)
              : errors.name.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="manager-profile-email" className="block text-sm font-medium text-text-secondary mb-1.5">
          {t('COPY_EMAIL_ADDRESS')}
        </label>
        <input
          data-testid="manager_profile-manager-profile-main-manager-profile-email"
          id="manager-profile-email"
          type="email"
          value={user?.email ?? ''}
          readOnly
          className={READONLY_INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="manager-profile-phone" className="block text-sm font-medium text-text-secondary mb-1.5">
          {t('COPY_PHONE_NUMBER')}
        </label>
        <input
          data-testid="manager_profile-manager-profile-main-manager-profile-phone"
          id="manager-profile-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={PROFILE_PHONE_MAX}
          {...profileForm.register('phone')}
          className={INPUT_CLASS}
          aria-invalid={errors.phone ? 'true' : undefined}
          aria-describedby={errors.phone ? 'managerprofilemain-phone-error' : undefined}
        />
        {errors.phone && (
          <p id="managerprofilemain-phone-error" role="alert" className="text-xs text-danger-text mt-1">
            {errors.phone.message && PERSONAL_VALIDATION_KEYS.has(errors.phone.message)
              ? t(errors.phone.message)
              : errors.phone.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="manager-profile-role" className="block text-sm font-medium text-text-secondary mb-1.5">
          {t('COPY_ROLE')}
        </label>
        <input
          data-testid="manager_profile-manager-profile-main-manager-profile-role"
          id="manager-profile-role"
          value={user?.role ?? ''}
          readOnly
          className={READONLY_INPUT_CLASS}
        />
      </div>

      <div className="flex justify-end">
        <button
          data-testid="manager_profile-manager-profile-main-button-submit-1"
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className={SUBMIT_BUTTON_CLASS}
        >
          {isSubmitting ? (
            <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <Save size={18} strokeWidth={2} aria-hidden="true" />
          )}
          {t('COPY_SAVE_CHANGES')}
        </button>
      </div>
    </form>
  );
}
