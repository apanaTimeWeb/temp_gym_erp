// DATA FLOW: Owning module inputs → this hook state/derived result → consuming module-owned components.
'use client';
import { useEffect } from 'react';
import type { BaseSyntheticEvent } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldErrors } from 'react-hook-form';

import { EMPTY_REFERRAL_FORM } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/constants/manager_referrals_rewards_form_defaults.constants';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/hooks/useManagerReferralsRewardsLocalUnsavedChangesGuard';
import { useManagerReferralsRewardsLogic } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/hooks/useManagerReferralsRewardsLogic';
import { ManagerReferralsRewardsValidationError } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/hooks/useManagerReferralsRewardsMutations';
import { managerReferralFormSchema } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/schemas/manager_referrals_rewards_form.schemas';
import type { ManagerReferralFormValues } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/types/manager_referrals_rewards_form.types';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsLocalGetErrorMessage';

const REFERRAL_FIELD_ORDER: ReadonlyArray<keyof ManagerReferralFormValues> = [
  'referrerName', 'referrerId', 'refereeName', 'refereePhone',
];
const REFERRAL_FORM_FIELDS = new Set<keyof ManagerReferralFormValues>(REFERRAL_FIELD_ORDER);

function focusReferralField(fieldName: keyof ManagerReferralFormValues): void {
  const el = document.getElementById(`manager-referral-${String(fieldName)}`);
  if (!el) return;
  if (typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  el.focus({ preventScroll: true });
}

/** Owns the referrals form state, unsaved-draft guard, invalid-field focus, and server 400 validationErrors mapping. */
export function useManagerReferralsRewardsForm() {
  const t = useTranslations('MANAGER_REFERRALS_REWARDS');
  const logic = useManagerReferralsRewardsLogic();
  const form = useForm<ManagerReferralFormValues>({ resolver: zodResolver(managerReferralFormSchema), defaultValues: EMPTY_REFERRAL_FORM });
  // EFFECT: Reset the form only when the modal closes so failed submissions keep user input for correction/retry.
  useEffect(() => { if (!logic.isAddModalOpen) form.reset(EMPTY_REFERRAL_FORM); }, [form, logic.isAddModalOpen]);
  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(logic.isAddModalOpen && form.formState.isDirty && !logic.isCreating);
  const handleClose = () => { if (!logic.isCreating) void confirmAndClose(() => logic.setIsAddModalOpen(false)); };
  const handleInvalid = (fieldErrors: FieldErrors<ManagerReferralFormValues>) => {
    const firstField = REFERRAL_FIELD_ORDER.find((fieldName) => Boolean(fieldErrors[fieldName]));
    if (firstField) focusReferralField(firstField);
  };
  const submit = (event?: BaseSyntheticEvent) =>
    form.handleSubmit(async (values) => {
      form.clearErrors('root');
      try {
        await logic.createReferral(values);
        form.reset(EMPTY_REFERRAL_FORM);
        logic.setIsAddModalOpen(false);
      } catch (error: unknown) {
        if (error instanceof ManagerReferralsRewardsValidationError && error.validationErrors?.length) {
          let hasFieldError = false;
          let firstField: keyof ManagerReferralFormValues | null = null;
          for (const item of error.validationErrors) {
            const fieldName = item.field as keyof ManagerReferralFormValues;
            if (REFERRAL_FORM_FIELDS.has(fieldName)) {
              form.setError(fieldName, { type: 'server', message: item.message });
              if (!firstField) firstField = fieldName;
              hasFieldError = true;
            }
          }
          form.setError('root', {
            type: 'server',
            message: hasFieldError ? error.message : (error.validationErrors[0]?.message || error.message),
          });
          if (firstField) focusReferralField(firstField);
          return;
        }
        form.setError('root', { type: 'server', message: ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')) });
      }
    }, handleInvalid)(event);
  return { ...logic, form, handleClose, submit };
}
