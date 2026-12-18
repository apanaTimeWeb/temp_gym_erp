"use client";
// RESPONSIBILITY: Banking and UPI payout section for the Trainer Personal Profile form.
import { Landmark } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import type { TrainerProfileFormValues } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountPersonalProfileProfileTypes';

export interface TrainerProfilePayoutSectionProps {
  profileForm: UseFormReturn<TrainerProfileFormValues>;
  hasPayoutReady: boolean;
}

export default function TrainerAccountPersonalProfilePayoutSection({
  profileForm,
  hasPayoutReady,
}: TrainerProfilePayoutSectionProps) {
  const t = useTranslations('TRAINER_PROFILE');
  const { errors } = profileForm.formState;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl border border-border bg-success-bg text-success-text flex items-center justify-center shrink-0">
            <Landmark size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-text-primary">{t('TEXT_BANKING_PAYOUT_TITLE')}</h2>
            <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_BANKING_PAYOUT_DESCRIPTION')}</p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
            hasPayoutReady
              ? 'border-border bg-success-bg text-success-text'
              : 'border-border bg-input text-text-secondary'
          }`}
        >
          {hasPayoutReady ? t('TEXT_PAYOUT_READY') : t('TEXT_SETUP_PENDING')}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="trainer-payout-holder" className="block text-sm font-medium text-text-secondary mb-1.5">
            {t('TEXT_ACCOUNT_HOLDER_NAME')}
          </label>
          <input
            id="trainer-payout-holder"
            {...profileForm.register('accountHolderName')}
            aria-invalid={Boolean(errors.accountHolderName)}
            aria-describedby={errors.accountHolderName ? 'trainer-payout-holder-error' : undefined}
            placeholder={t('PLACEHOLDER_ACCOUNT_HOLDER_NAME')}
            className={`h-11 min-h-11 w-full px-4 bg-input border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              errors.accountHolderName ? 'border-danger' : 'border-border-input'
            }`}
            data-testid="trainer_profile-payout-holder"
          />
          {errors.accountHolderName && (
            <p className="text-xs text-danger mt-1" id="trainer-payout-holder-error">
              {t(errors.accountHolderName.message ?? 'TEXT_VALIDATION_ERROR')}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="trainer-payout-bank" className="block text-sm font-medium text-text-secondary mb-1.5">
            {t('TEXT_BANK_NAME')}
          </label>
          <input
            id="trainer-payout-bank"
            {...profileForm.register('bankName')}
            aria-invalid={Boolean(errors.bankName)}
            aria-describedby={errors.bankName ? 'trainer-payout-bank-error' : undefined}
            placeholder={t('PLACEHOLDER_BANK_NAME')}
            className={`h-11 min-h-11 w-full px-4 bg-input border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              errors.bankName ? 'border-danger' : 'border-border-input'
            }`}
            data-testid="trainer_profile-payout-bank"
          />
          {errors.bankName && (
            <p className="text-xs text-danger mt-1" id="trainer-payout-bank-error">
              {t(errors.bankName.message ?? 'TEXT_VALIDATION_ERROR')}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="trainer-payout-account" className="block text-sm font-medium text-text-secondary mb-1.5">
            {t('TEXT_ACCOUNT_NUMBER')}
          </label>
          <input
            id="trainer-payout-account"
            {...profileForm.register('accountNumber')}
            aria-invalid={Boolean(errors.accountNumber)}
            aria-describedby={errors.accountNumber ? 'trainer-payout-account-error' : undefined}
            placeholder={t('PLACEHOLDER_ACCOUNT_NUMBER')}
            className={`h-11 min-h-11 w-full px-4 bg-input border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-mono ${
              errors.accountNumber ? 'border-danger' : 'border-border-input'
            }`}
            data-testid="trainer_profile-payout-account"
          />
          {errors.accountNumber && (
            <p className="text-xs text-danger mt-1" id="trainer-payout-account-error">
              {t(errors.accountNumber.message ?? 'TEXT_VALIDATION_ERROR')}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="trainer-payout-ifsc" className="block text-sm font-medium text-text-secondary mb-1.5">
            {t('TEXT_IFSC_CODE')}
          </label>
          <input
            id="trainer-payout-ifsc"
            {...profileForm.register('ifscCode')}
            aria-invalid={Boolean(errors.ifscCode)}
            aria-describedby={errors.ifscCode ? 'trainer-payout-ifsc-error' : undefined}
            placeholder={t('PLACEHOLDER_IFSC_CODE')}
            className={`h-11 min-h-11 w-full px-4 bg-input border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring uppercase font-mono ${
              errors.ifscCode ? 'border-danger' : 'border-border-input'
            }`}
            data-testid="trainer_profile-payout-ifsc"
          />
          {errors.ifscCode && (
            <p className="text-xs text-danger mt-1" id="trainer-payout-ifsc-error">
              {t(errors.ifscCode.message ?? 'TEXT_VALIDATION_ERROR')}
            </p>
          )}
        </div>

        <div className="md:col-span-2">
          <label htmlFor="trainer-payout-upi" className="block text-sm font-medium text-text-secondary mb-1.5">
            {t('TEXT_UPI_ID')}
          </label>
          <input
            id="trainer-payout-upi"
            {...profileForm.register('upiId')}
            aria-invalid={Boolean(errors.upiId)}
            aria-describedby={errors.upiId ? 'trainer-payout-upi-error' : undefined}
            placeholder={t('PLACEHOLDER_UPI_ID')}
            className={`h-11 min-h-11 w-full px-4 bg-input border rounded-xl text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-mono ${
              errors.upiId ? 'border-danger' : 'border-border-input'
            }`}
            data-testid="trainer_profile-payout-upi"
          />
          {errors.upiId && (
            <p className="text-xs text-danger mt-1" id="trainer-payout-upi-error">
              {t(errors.upiId.message ?? 'TEXT_VALIDATION_ERROR')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
