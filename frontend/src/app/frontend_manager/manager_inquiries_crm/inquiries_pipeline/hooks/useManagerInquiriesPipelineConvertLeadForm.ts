// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useEffect, useMemo, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, useWatch } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';

import { getManagerInquiriesPipelineErrorMessage, ManagerInquiriesPipelineDomainError } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineDomainError';
import { showManagerInquiriesPipelineErrorToast } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineErrorToast';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { INQUIRIES_CYCLE_LABELS, INQUIRIES_GENDER_OPTIONS } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline_convert.constants';
import { ManagerInquiriesPipelineCalculatePriceForCycle as getPriceForCycleSnapshot } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineCalculatePriceForCycle';
import { EMPTY_CONVERT_FORM } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline_form_defaults.constants';
import { useManagerInquiriesPipelineLogic } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineLogic';
import { useInquiryPlansSnapshotQuery } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineQueries';
import { managerConvertLeadFormSchema } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/schemas/manager_inquiries_pipeline_convert_lead_form.schemas';
import type { ConvertLeadFormValues } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline_form.types';
import type { PlanSnapshot } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline_plan_snapshot.types';
/** Adds billing months with end-of-month clamping; date-only values are handled in UTC to avoid timezone drift. */
export function calculateManagerInquiryExpiryDate(joinDate: string, billingCycle: string, customDays = 0): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(joinDate);
  if (!match) return null;
  const year = Number(match[1]); const month = Number(match[2]) - 1; const day = Number(match[3]);
  const source = new Date(Date.UTC(year, month, day));
  if (source.getUTCFullYear() !== year || source.getUTCMonth() !== month || source.getUTCDate() !== day) return null;
  const monthsByCycle: Record<string, number> = { ONE_MONTH: 1, THREE_MONTHS: 3, SIX_MONTHS: 6, TWELVE_MONTHS: 12 };
  const months = monthsByCycle[billingCycle];
  if (months !== undefined) {
    const targetMonthStart = new Date(Date.UTC(year, month + months, 1));
    const targetYear = targetMonthStart.getUTCFullYear(); const targetMonth = targetMonthStart.getUTCMonth();
    const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
    const expiry = new Date(Date.UTC(targetYear, targetMonth, Math.min(day, lastDay)));
    return expiry.toISOString().slice(0, 10);
  }
  if (billingCycle === 'CUSTOM' && Number.isSafeInteger(customDays) && customDays >= 1) {
    source.setUTCDate(source.getUTCDate() + customDays);
    return source.toISOString().slice(0, 10);
  }
  return null;
}

export type ManagerInquiriesPipelineConvertLeadSuccessData = { gymId: string; name: string; phone: string; planName: string; joinDate: string; expiryDate: string; paidAmount: number; pendingAmount: number; aadhaar?: string };

/** Coordinates lead conversion calculations and the two-step conversion/status mutation flow. */
/**
 * @description Coordinates inquiries feature state and its documented UI/API boundary through useManagerInquiriesPipelineConvertLeadForm.
 * @dependencies Uses useManagerInquiriesPipelineLogic, useManagerInquiriesPipelineQueries, ManagerInquiriesPipelineConvertLeadFormSchema, ManagerInquiriesPipelineFormTypes.
 * @edge-case preserves explicit loading state until the query or mutation settles.
 */
/**
 * @description Owns the Manager Inquiries convert-lead form lifecycle, validation, confirmation, and submission state.
 * @dependencies Uses the module schema, mutation hook, translations, and unsaved-change protection.
 * @edge-case Prevents duplicate conversion and preserves dirty state until successful completion or explicit discard.
 */
/** @description Module-owned custom hook for the owning Manager feature. @dependencies Uses documented module state/API infrastructure only. @edge-case Preserves loading, empty, error, retry, and permission-sensitive behavior defined by the feature contract. */
// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
/**
 * @description useManagerInquiriesPipelineConvertLeadForm owns the inquiries feature-level flow described by the module contract.
 * @dependencies Uses feature-owned APIs, query keys, schemas, types, constants, stores, and approved global infrastructure only.
 * @edge-case Preserves loading, empty, error, retry, cancellation, permission, and direct-URL behavior documented for this flow.
 */
const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW']);
const THREE_DECIMAL_CURRENCIES = new Set(['BHD', 'IQD', 'JOD', 'KWD']);

export function getInquiryCurrencyDivisor(currencyCode: string): number {
  if (ZERO_DECIMAL_CURRENCIES.has(currencyCode)) return 1;
  if (THREE_DECIMAL_CURRENCIES.has(currencyCode)) return 1000;
  return 100;
}

const CONVERT_FORM_FIELDS = new Set<keyof ConvertLeadFormValues>(['name', 'email', 'phone', 'address', 'aadhaar', 'gender', 'billingCycle', 'customDays', 'planId', 'joinDate', 'expiryDate', 'totalAmount', 'paidAmount', 'paymentMethod', 'medicalHistory']);

/** @description Owns lead conversion form lifecycle, backend 400 validationError mapping, and unsaved-change protection. */
export function useManagerInquiriesPipelineConvertLeadForm() {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');
  const { convertLead: activeLead, closeConvert, convertLeadMutation } = useManagerInquiriesPipelineLogic();
  const { data: plansData, isPending: plansLoading, isError: plansError, refetch: refetchPlans } = useInquiryPlansSnapshotQuery();
  const plans = useMemo(() => (plansData || []) as PlanSnapshot[], [plansData]);
  const form = useForm<ConvertLeadFormValues>({ resolver: zodResolver(managerConvertLeadFormSchema), defaultValues: EMPTY_CONVERT_FORM });
  const { reset, setValue, setError, clearErrors, handleSubmit, control, formState: { isDirty } } = form;
  const [saving, setSaving] = useState(false);
  const [successData, setSuccessData] = useState<ManagerInquiriesPipelineConvertLeadSuccessData | null>(null);
  const [planId, billingCycle, customDays, joinDate] = useWatch({
    control,
    name: ['planId', 'billingCycle', 'customDays', 'joinDate'],
  });
// EFFECT: Effect lifecycle and dependency list are intentionally scoped to values that control this side effect.
  useEffect(() => {
    if (activeLead) {
      const today = new Date().toISOString().split('T')[0] || '';
      const initialExpiry = calculateManagerInquiryExpiryDate(today, 'ONE_MONTH') || '';
      const leadInterest = (activeLead.interest || '').toLowerCase().trim();
      const matchingPlan = plans.find(
        (p) =>
          String(p.id) === activeLead.interest ||
          p.name.toLowerCase() === leadInterest ||
          (leadInterest && (p.name.toLowerCase().includes(leadInterest) || leadInterest.includes(p.name.toLowerCase())))
      );
      reset({
        ...EMPTY_CONVERT_FORM,
        name: activeLead.name,
        phone: (activeLead.phone || '').replace(/[\s-]/g, ''),
        email: activeLead.email || '',
        planId: matchingPlan ? String(matchingPlan.id) : '',
        medicalHistory: activeLead.notes || '',
        joinDate: today,
        expiryDate: initialExpiry,
      });
    }
  }, [activeLead, reset, plans]);
  useEffect(() => { if (!planId || !billingCycle) return; const selectedPlan = plans.find((plan) => String(plan.id) === String(planId)); const priceMinor = getPriceForCycleSnapshot(selectedPlan, billingCycle, Number(customDays) || 0); const divisor = getInquiryCurrencyDivisor(ManagerEnvConfig.currencyCode); const priceMajor = priceMinor / divisor; setValue('totalAmount', priceMajor, { shouldValidate: true }); setValue('paidAmount', priceMajor, { shouldValidate: true }); }, [billingCycle, customDays, setValue, planId, plans]);
// EFFECT: Effect lifecycle and dependency list are intentionally scoped to values that control this side effect.
  useEffect(() => { if (!joinDate || !billingCycle) { setValue('expiryDate', '', { shouldValidate: true }); return; } const expiryDate = calculateManagerInquiryExpiryDate(joinDate, billingCycle, Number(customDays) || 0); setValue('expiryDate', expiryDate ?? '', { shouldValidate: true }); }, [billingCycle, customDays, setValue, joinDate]);
  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(Boolean(activeLead) && isDirty && !saving);
  const handleClose = () => { void confirmAndClose(closeConvert); };
  const submit = handleSubmit(async (data) => {
    if (!activeLead) return;
    clearErrors('root');
    setSaving(true);
    try {
      const divisor = getInquiryCurrencyDivisor(ManagerEnvConfig.currencyCode);
      const totalMinor = Math.round((data.totalAmount || 0) * divisor);
      const paidMinor = Math.round((data.paidAmount || 0) * divisor);
      const pendingMinor = Math.max(0, totalMinor - paidMinor);
      const payload: Record<string, unknown> = {
        name: data.name, ...(data.email ? { email: data.email } : {}), phone: data.phone,
        ...(data.address ? { address: data.address } : {}), ...(data.aadhaar ? { aadhaar: data.aadhaar } : {}),
        gender: data.gender, billingCycle: data.billingCycle,
        ...(data.billingCycle === 'CUSTOM' && data.customDays ? { customDays: data.customDays } : {}),
        planId: data.planId, joinDate: data.joinDate, ...(data.expiryDate ? { expiryDate: data.expiryDate } : {}),
        paidAmountMinor: paidMinor, currency: ManagerEnvConfig.currencyCode,
        ...(data.paymentMethod ? { paymentMethod: data.paymentMethod } : {}),
        ...(data.medicalHistory ? { medicalHistory: data.medicalHistory } : {}),
      };
      const res = await convertLeadMutation({ id: activeLead.id, data: payload });
      const planName = plans.find((plan) => String(plan.id) === String(data.planId))?.name || 'Membership';
      setSuccessData({ gymId: res?.data?.memberId || '—', name: data.name, phone: data.phone, planName, joinDate: data.joinDate || '', expiryDate: data.expiryDate || '', paidAmount: paidMinor, pendingAmount: pendingMinor, aadhaar: data.aadhaar });
      reset(data);
    } catch (error: unknown) {
      if (error instanceof ManagerInquiriesPipelineDomainError && error.validationErrors?.length) {
        for (const item of error.validationErrors) {
          if (CONVERT_FORM_FIELDS.has(item.field as keyof ConvertLeadFormValues)) {
            setError(item.field as keyof ConvertLeadFormValues, { type: 'server', message: item.message });
          }
        }
      }
      setError('root', { type: 'server', message: getManagerInquiriesPipelineErrorMessage(error, t('TEXT_GENERIC_ERROR')) });
      showManagerInquiriesPipelineErrorToast(error, `manager-inquiries-convert-${activeLead.id}-error`, t('TEXT_GENERIC_ERROR'));
    } finally {
      setSaving(false);
    }
  });
  return { activeLead, plans, plansLoading, plansError, refetchPlans, form, planId, billingCycle, customDays, INQUIRIES_CYCLE_LABELS, INQUIRIES_GENDER_OPTIONS, saving, successData, submit, handleClose, closeConvert };
}
