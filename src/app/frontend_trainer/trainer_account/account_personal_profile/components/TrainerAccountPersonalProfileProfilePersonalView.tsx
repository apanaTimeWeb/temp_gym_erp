"use client";
// RESPONSIBILITY: Personal details form view for the Trainer Profile feature.
import { useTranslations } from 'next-intl';
import { useWatch } from 'react-hook-form';
import { Loader2, Lock, RotateCcw, Save, UserCircle2 } from 'lucide-react';
import TrainerAccountPersonalProfileCoachingSection from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileCoachingSection';
import TrainerAccountPersonalProfileSectionErrorBoundary from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileSectionErrorBoundary';
import TrainerAccountPersonalProfileSidebarSnapshot from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfileSidebarSnapshot';
import TrainerAccountPersonalProfilePayoutSection from '@/app/frontend_trainer/trainer_account/account_personal_profile/components/TrainerAccountPersonalProfilePayoutSection';
import { TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES } from '@/app/frontend_trainer/trainer_account/account_personal_profile/config/trainer_account_personal_profile.url_config';
import type { TrainerProfilePersonalViewProps } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountAccountPersonalProfileAuxiliaryTypes';
import type { TrainerProfileFormValues } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountPersonalProfileProfileTypes';

function sanitizePhoneValue(raw: string): string {
  const cleaned = raw.replace(/[^\d+\s-]/g, '');
  const leadingPlus = cleaned.startsWith('+') ? '+' : '';
  return `${leadingPlus}${cleaned.replace(/\+/g, '')}`.slice(0, 30);
}

export default function TrainerProfilePersonalView({
  profileForm,
  user,
  saveProfile,
  saveProfilePending,
}: TrainerProfilePersonalViewProps) {
  const t = useTranslations('TRAINER_PROFILE');
  const { errors } = profileForm.formState;

  const watchedName = useWatch({ control: profileForm.control, name: 'name' }) ?? '';
  const watchedPhone = useWatch({ control: profileForm.control, name: 'phone' }) ?? '';
  const watchedSpecs = useWatch({ control: profileForm.control, name: 'specialization' }) ?? [];
  const watchedBio = useWatch({ control: profileForm.control, name: 'bio' }) ?? '';
  const watchedBankName = useWatch({ control: profileForm.control, name: 'bankName' }) ?? '';
  const watchedAccountNumber = useWatch({ control: profileForm.control, name: 'accountNumber' }) ?? '';
  const watchedIfsc = useWatch({ control: profileForm.control, name: 'ifscCode' }) ?? '';
  const watchedUpi = useWatch({ control: profileForm.control, name: 'upiId' }) ?? '';

  const hasBasicInfo = Boolean(watchedName.trim()) && Boolean(watchedPhone.trim());
  const hasSpecs = watchedSpecs.length > 0;
  const hasBio = Boolean(watchedBio.trim());
  const hasPayoutReady =
    Boolean(watchedUpi.trim()) ||
    (Boolean(watchedBankName.trim()) && Boolean(watchedAccountNumber.trim()) && Boolean(watchedIfsc.trim()));

  const completedSteps = [hasBasicInfo, hasSpecs, hasBio, hasPayoutReady].filter(Boolean).length;
  const completionPct = Math.round((completedSteps / 4) * 100);

  const handleInvalidSubmit = (formErrors: Record<string, unknown>) => {
    const firstInvalidField = Object.keys(formErrors)[0] as keyof TrainerProfileFormValues | undefined;
    if (!firstInvalidField) return;
    profileForm.setFocus(firstInvalidField);
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (active instanceof HTMLElement && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <form
      noValidate
      onSubmit={profileForm.handleSubmit(
        (values) => {
          void saveProfile(values).catch(() => undefined);
        },
        handleInvalidSubmit,
      )}
      className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
      data-testid="trainer_profile-trainerprofilemain-form_3"
    >
      <TrainerAccountPersonalProfileSectionErrorBoundary
        sectionName="snapshot"
        route={TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES.LIST}
      >
        <TrainerAccountPersonalProfileSidebarSnapshot
          user={user}
          watchedSpecs={watchedSpecs}
          hasBasicInfo={hasBasicInfo}
          hasSpecs={hasSpecs}
          hasBio={hasBio}
          hasPayoutReady={hasPayoutReady}
          completedSteps={completedSteps}
          completionPct={completionPct}
        />
      </TrainerAccountPersonalProfileSectionErrorBoundary>

      <div className="xl:col-span-8 space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex items-start gap-3 border-b border-border pb-4">
            <div className="h-10 w-10 rounded-xl border border-border bg-info-bg text-info-text flex items-center justify-center shrink-0">
              <UserCircle2 size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-primary">{t('TEXT_PERSONAL_INFORMATION')}</h2>
              <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_PERSONAL_INFO_SUBTITLE')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trainer-profile-name" className="block text-sm font-medium text-text-secondary mb-1.5">
                {t('TEXT_FULL_NAME')}
              </label>
              <input
                id="trainer-profile-name"
                maxLength={120}
                {...profileForm.register('name')}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'trainer-profile-name-error' : undefined}
                className={`h-11 min-h-11 w-full px-4 bg-input border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  errors.name ? 'border-danger' : 'border-border-input'
                }`}
                data-testid="trainer_profile-trainerprofilemain-input_4"
              />
              {errors.name && (
                <p className="text-xs text-danger-text mt-1" id="trainer-profile-name-error" data-testid="trainer_profile-main-name_error">
                  {t(errors.name.message ?? 'TEXT_VALIDATION_ERROR')}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="trainer-profile-email" className="block text-sm font-medium text-text-secondary">
                  {t('TEXT_EMAIL_ADDRESS')}
                </label>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary">
                  <Lock size={14} strokeWidth={2} aria-hidden="true" />
                  <span>{t('TEXT_MANAGED')}</span>
                </span>
              </div>
              <input
                id="trainer-profile-email"
                value={user.email}
                readOnly
                className="h-11 min-h-11 w-full px-4 bg-input border border-dashed border-border rounded-xl text-text-secondary text-sm cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="trainer_profile-trainerprofilemain-input_5"
              />
            </div>

            <div>
              <label htmlFor="trainer-profile-phone" className="block text-sm font-medium text-text-secondary mb-1.5">
                {t('TEXT_PHONE_NUMBER')}
              </label>
              <input
                id="trainer-profile-phone"
                type="tel"
                maxLength={30}
                {...profileForm.register('phone', {
                  onChange: (event: { target: HTMLInputElement }) => {
                    event.target.value = sanitizePhoneValue(event.target.value);
                  },
                })}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'trainer-profile-phone-error' : undefined}
                className={`h-11 min-h-11 w-full px-4 bg-input border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  errors.phone ? 'border-danger' : 'border-border-input'
                }`}
                data-testid="trainer_profile-trainerprofilemain-input_6"
              />
              {errors.phone && (
                <p className="text-xs text-danger-text mt-1" id="trainer-profile-phone-error" data-testid="trainer_profile-main-phone_error">
                  {t(errors.phone.message ?? 'TEXT_VALIDATION_ERROR')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="trainer-profile-experience" className="block text-sm font-medium text-text-secondary mb-1.5">
                {t('TEXT_EXPERIENCE_YEARS_LABEL')}
              </label>
              <input
                id="trainer-profile-experience"
                type="number"
                min="0"
                max="50"
                {...profileForm.register('experienceYears', {
                  setValueAs: (value: unknown) => {
                    if (value === '' || value === null || value === undefined) return undefined;
                    const parsed = Number(value);
                    return Number.isFinite(parsed) ? parsed : undefined;
                  },
                })}
                aria-invalid={Boolean(errors.experienceYears)}
                aria-describedby={errors.experienceYears ? 'trainer-profile-experience-error' : undefined}
                placeholder={t('PLACEHOLDER_EXPERIENCE_YEARS')}
                className={`h-11 min-h-11 w-full px-4 bg-input border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  errors.experienceYears ? 'border-danger' : 'border-border-input'
                }`}
                data-testid="trainer_profile-trainerprofilemain-input-experience"
              />
              {errors.experienceYears && (
                <p className="text-xs text-danger-text mt-1" id="trainer-profile-experience-error">
                  {t(errors.experienceYears.message ?? 'TEXT_VALIDATION_ERROR')}
                </p>
              )}
            </div>
          </div>
        </section>

        <TrainerAccountPersonalProfileSectionErrorBoundary
          sectionName="coaching"
          route={TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES.LIST}
        >
          <TrainerAccountPersonalProfileCoachingSection
            profileForm={profileForm}
            watchedSpecs={watchedSpecs}
            watchedBio={watchedBio}
          />
        </TrainerAccountPersonalProfileSectionErrorBoundary>

        <TrainerAccountPersonalProfileSectionErrorBoundary
          sectionName="payout"
          route={TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES.LIST}
        >
          <TrainerAccountPersonalProfilePayoutSection profileForm={profileForm} hasPayoutReady={hasPayoutReady} />
        </TrainerAccountPersonalProfileSectionErrorBoundary>

        {errors.root?.message && (
          <div role="alert" className="rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm font-medium text-danger-text">
            {errors.root.message}
          </div>
        )}

        <div className="rounded-2xl border border-border bg-card p-4 sm:px-6 shadow-card flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-text-secondary">
            {profileForm.formState.isDirty
              ? t('TEXT_ACTION_BAR_DIRTY')
              : t('TEXT_ACTION_BAR_CLEAN')}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => profileForm.reset()}
              disabled={!profileForm.formState.isDirty || saveProfilePending}
              data-testid="trainer_profile-reset-button"
              className="h-11 min-h-11 inline-flex items-center justify-center gap-2 px-4 border border-border bg-input text-text-secondary hover:text-text-primary hover:bg-surface-hover text-sm font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
            >
              <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_RESET')}</span>
            </button>
            <button
              type="submit"
              disabled={saveProfilePending}
              className="h-11 min-h-11 min-w-36 inline-flex items-center justify-center gap-2 px-5 bg-primary hover:bg-primary-hover text-on-primary text-sm font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
              data-testid="trainer_profile-trainerprofilemain-button_8"
            >
              {saveProfilePending ? (
                <>
                  <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" strokeWidth={2} aria-hidden="true" />
                  <span>{t('TEXT_SAVING')}</span>
                </>
              ) : (
                <>
                  <Save size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{t('TEXT_SAVE_CHANGES')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
