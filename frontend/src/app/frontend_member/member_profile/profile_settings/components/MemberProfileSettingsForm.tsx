'use client';
// RESPONSIBILITY: RHF v7 + Zod v4 self-service member profile form with unsaved changes guard and accessible validation.
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';

import { useMemberProfileUnsavedGuard } from '@/app/frontend_member/member_profile/profile_settings/hooks/useMemberProfileUnsavedGuard';
import {
  memberProfileFormSchema,
  type MemberProfileFormValues,
} from '@/app/frontend_member/member_profile/profile_settings/schemas/member_profile_settings.schemas';

import type { MemberProfileData } from '@/app/frontend_member/member_profile/profile_settings/types/member_profile_settings.types';

export interface MemberProfileSettingsFormProps {
  profile: MemberProfileData;
  isSaving: boolean;
  onSubmitProfile: (values: MemberProfileFormValues) => Promise<boolean>;
}

export function MemberProfileSettingsForm({
  profile,
  isSaving,
  onSubmitProfile,
}: MemberProfileSettingsFormProps) {
  const t = useTranslations('MEMBER_PROFILE_SETTINGS');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<MemberProfileFormValues>({
    resolver: zodResolver(memberProfileFormSchema),
    defaultValues: {
      phone: profile.phone ?? '',
      address: profile.address ?? '',
      bloodGroup: profile.bloodGroup ?? '',
      emergencyContactName: profile.emergencyContactName ?? '',
      emergencyContactPhone: profile.emergencyContactPhone ?? '',
    },
    shouldFocusError: true,
  });

  useMemberProfileUnsavedGuard(isDirty);

  const onValid = async (values: MemberProfileFormValues): Promise<void> => {
    const ok = await onSubmitProfile(values);
    if (ok) reset(values);
  };

  return (
    <form
      noValidate
      onSubmit={(e) => void handleSubmit(onValid)(e)}
      className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-card"
    >
      <div>
        <label htmlFor="mp-phone" className="block text-xs font-semibold text-secondary uppercase mb-1">
          {t('LABELS.PHONE')}
        </label>
        <input
          id="mp-phone"
          type="tel"
          maxLength={20}
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? 'mp-phone-error' : undefined}
          data-testid="member-profile-phone"
          {...register('phone')}
          className="w-full min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
        {errors.phone?.message && (
          <p id="mp-phone-error" role="alert" className="mt-1 text-xs text-danger-text">
            {t(errors.phone.message)}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="mp-address" className="block text-xs font-semibold text-secondary uppercase mb-1">
          {t('LABELS.ADDRESS')}
        </label>
        <input
          id="mp-address"
          type="text"
          maxLength={300}
          aria-invalid={Boolean(errors.address)}
          aria-describedby={errors.address ? 'mp-address-error' : undefined}
          data-testid="member-profile-address"
          {...register('address')}
          className="w-full min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
        {errors.address?.message && (
          <p id="mp-address-error" role="alert" className="mt-1 text-xs text-danger-text">
            {t(errors.address.message)}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="mp-blood" className="block text-xs font-semibold text-secondary uppercase mb-1">
          {t('LABELS.BLOOD_GROUP')}
        </label>
        <input
          id="mp-blood"
          type="text"
          maxLength={10}
          placeholder={t('PLACEHOLDERS.BLOOD_GROUP')}
          aria-invalid={Boolean(errors.bloodGroup)}
          aria-describedby={errors.bloodGroup ? 'mp-blood-error' : undefined}
          data-testid="member-profile-blood"
          {...register('bloodGroup')}
          className="w-full min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
        {errors.bloodGroup?.message && (
          <p id="mp-blood-error" role="alert" className="mt-1 text-xs text-danger-text">
            {t(errors.bloodGroup.message)}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="mp-em-name" className="block text-xs font-semibold text-secondary uppercase mb-1">
            {t('LABELS.EMERGENCY_NAME')}
          </label>
          <input
            id="mp-em-name"
            type="text"
            maxLength={120}
            aria-invalid={Boolean(errors.emergencyContactName)}
            data-testid="member-profile-em-name"
            {...register('emergencyContactName')}
            className="w-full min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {errors.emergencyContactName?.message && (
            <p role="alert" className="mt-1 text-xs text-danger-text">
              {t(errors.emergencyContactName.message)}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="mp-em-phone" className="block text-xs font-semibold text-secondary uppercase mb-1">
            {t('LABELS.EMERGENCY_PHONE')}
          </label>
          <input
            id="mp-em-phone"
            type="tel"
            maxLength={20}
            aria-invalid={Boolean(errors.emergencyContactPhone)}
            data-testid="member-profile-em-phone"
            {...register('emergencyContactPhone')}
            className="w-full min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {errors.emergencyContactPhone?.message && (
            <p role="alert" className="mt-1 text-xs text-danger-text">
              {t(errors.emergencyContactPhone.message)}
            </p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={isSaving}
        data-testid="member-profile-save-btn"
        className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors disabled:opacity-50"
      >
        {isSaving && <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />}
        {isSaving ? t('ACTIONS.SAVING') : t('ACTIONS.SAVE')}
      </button>
    </form>
  );
}
