// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useMemo, useRef } from 'react';
import type { BaseSyntheticEvent } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { parseISO } from 'date-fns';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';

import { MANAGER_MEMBERSHIP_LIFECYCLE_ACTIVE_MEMBER_STATUS } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/constants/manager_membership_lifecycle.constants';
import { useManagerMembershipLifecycleLogic } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleLogic';
import { useManagerMembershipLifecycleMembershipMutations } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleMembershipMutations';
import { useManagerMembershipLifecycleMembershipOverviewQuery } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleMembershipQueries';
import { managerPlansActivateSchema, managerPlansFreezeSchema, managerPlansRenewSchema } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/schemas/manager_membership_lifecycle_membership_forms.schemas';
import {
  showManagerMembershipLifecycleErrorToast,
  showManagerMembershipLifecycleSuccessToast,
} from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleErrorToast';
import { createManagerMembershipLifecycleIdempotencyKey } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleIdempotency';
import { mapMembershipLifecycleValidationError } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleMapValidationError';
import type { ManagerMembershipLifecycleActivateForm, ManagerMembershipLifecycleFreezeForm, ManagerMembershipLifecycleRenewForm } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/types/manager_membership_lifecycle_membership_form.types';
/** Coordinates the three independent membership forms and their mutation lifecycles. */
/**
 * @description Coordinates plans feature state and its documented UI/API boundary through useManagerMembershipLifecycleMembershipForms.
 * @dependencies Uses ManagerConfirmProvider, ManagerIdempotency, ManagerInfrastructureShowSuccessToast and ManagerInfrastructureShowErrorToast, ManagerUnsavedChangesGuard.
 * @edge-case surfaces request errors without exposing transport details; preserves explicit loading state until the query or mutation settles; reuses the caller-provided idempotency key for the same mutation intent.
 */
/**
 * @description Owns Manager Plans membership activation, renewal, and freeze form workflows.
 * @dependencies Uses module-owned schemas, mutations, confirmation, idempotency, and query cache reconciliation.
 * @edge-case Prevents duplicate operations and preserves dirty state until each successful mutation completes.
 */
/** @description Module-owned custom hook for the owning Manager feature. @dependencies Uses documented module state/API infrastructure only. @edge-case Preserves loading, empty, error, retry, and permission-sensitive behavior defined by the feature contract. */
// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
/**
 * @description useManagerMembershipLifecycleMembershipForms owns the plans feature-level flow described by the module contract.
 * @dependencies Uses feature-owned APIs, query keys, schemas, types, constants, stores, and approved global infrastructure only.
 * @edge-case Preserves loading, empty, error, retry, cancellation, permission, and direct-URL behavior documented for this flow.
 */
export function useManagerMembershipLifecycleMembershipForms() {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');
  const locale = useLocale();
  const { plans, activeTab, setActiveTab } = useManagerMembershipLifecycleLogic();
  const overviewQuery = useManagerMembershipLifecycleMembershipOverviewQuery();
  const { activateMutation, renewMutation, freezeMutation } = useManagerMembershipLifecycleMembershipMutations();
  const { confirm } = useConfirm();
  const activateForm = useForm<ManagerMembershipLifecycleActivateForm>({ resolver: zodResolver(managerPlansActivateSchema), defaultValues: { memberId: '', planId: '', startDate: '', couponCode: '' } });
  const renewForm = useForm<ManagerMembershipLifecycleRenewForm>({ resolver: zodResolver(managerPlansRenewSchema), defaultValues: { memberId: '', planId: '', newExpiryDate: '', couponCode: '' } });
  const freezeForm = useForm<ManagerMembershipLifecycleFreezeForm>({ resolver: zodResolver(managerPlansFreezeSchema), defaultValues: { memberId: '', freezeFrom: '', freezeUntil: '' } });
  const activateKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const renewKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const freezeKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const isDirty = activateForm.formState.isDirty || renewForm.formState.isDirty || freezeForm.formState.isDirty;
  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(isDirty);

  const resolvedOverview = overviewQuery.data ?? null;
  const memberOptions = useMemo(() => (resolvedOverview?.memberOptions ?? []).filter((member) => member.status !== 'BLACKLISTED').map((member) => ({ value: member.id, label: `${member.name} (${member.phone})` })), [resolvedOverview]);
  const planOptions = useMemo(() => plans.map((plan) => ({ value: plan.id, label: `${plan.name} — ${plan.tier}` })), [plans]);
  const freezeMemberOptions = useMemo(() => (resolvedOverview?.memberOptions ?? []).filter((member) => member.status === MANAGER_MEMBERSHIP_LIFECYCLE_ACTIVE_MEMBER_STATUS).map((member) => ({ value: member.id, label: `${member.name} (${member.phone})` })), [resolvedOverview]);
  const formatExpiry = (value: string) => { const parsed = parseISO(value); return Number.isNaN(parsed.getTime()) ? '—' : new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(parsed); };

  const submitActivate = (event?: BaseSyntheticEvent) => activateForm.handleSubmit(async (data) => {
    activateForm.clearErrors('root');
    const confirmed = await confirm({ title: t('CONFIRM_MEMBERSHIP_ACTIVATION_TITLE'), message: t('CONFIRM_MEMBERSHIP_ACTIVATION_MESSAGE'), confirmText: t('CONFIRM_MEMBERSHIP_ACTIVATE'), type: 'warning' });
    if (!confirmed) return;
    const fingerprint = JSON.stringify(data);
    if (activateKeyRef.current?.fingerprint !== fingerprint) activateKeyRef.current = { fingerprint, key: createManagerMembershipLifecycleIdempotencyKey() };
    const cleaned = { ...data, ...(data.couponCode?.trim() ? { couponCode: data.couponCode.trim().toUpperCase() } : { couponCode: undefined }) };
    try { const response = await activateMutation.mutateAsync({ payload: cleaned, idempotencyKey: activateKeyRef.current.key }); activateForm.reset(); activateKeyRef.current = null; showManagerMembershipLifecycleSuccessToast(response.message, 'manager-plans-activate-success'); } catch (error: unknown) { mapMembershipLifecycleValidationError(error, new Set<'memberId' | 'planId' | 'startDate' | 'couponCode'>(['memberId', 'planId', 'startDate', 'couponCode']), activateForm.setError, t('TEXT_GENERIC_ERROR')); showManagerMembershipLifecycleErrorToast(error, 'manager-plans-activate-error', t('TEXT_GENERIC_ERROR')); }
  })(event);
  const submitRenew = (event?: BaseSyntheticEvent) => renewForm.handleSubmit(async (data) => {
    renewForm.clearErrors('root');
    const confirmed = await confirm({ title: t('CONFIRM_MEMBERSHIP_RENEWAL_TITLE'), message: t('CONFIRM_MEMBERSHIP_RENEWAL_MESSAGE'), confirmText: t('CONFIRM_MEMBERSHIP_RENEW'), type: 'warning' });
    if (!confirmed) return;
    const fingerprint = JSON.stringify(data);
    if (renewKeyRef.current?.fingerprint !== fingerprint) renewKeyRef.current = { fingerprint, key: createManagerMembershipLifecycleIdempotencyKey() };
    const cleaned = { ...data, ...(data.couponCode?.trim() ? { couponCode: data.couponCode.trim().toUpperCase() } : { couponCode: undefined }) };
    try { const response = await renewMutation.mutateAsync({ payload: cleaned, idempotencyKey: renewKeyRef.current.key }); renewForm.reset(); renewKeyRef.current = null; showManagerMembershipLifecycleSuccessToast(response.message, 'manager-plans-renew-success'); } catch (error: unknown) { mapMembershipLifecycleValidationError(error, new Set<'memberId' | 'planId' | 'newExpiryDate' | 'couponCode'>(['memberId', 'planId', 'newExpiryDate', 'couponCode']), renewForm.setError, t('TEXT_GENERIC_ERROR')); showManagerMembershipLifecycleErrorToast(error, 'manager-plans-renew-error', t('TEXT_GENERIC_ERROR')); }
  })(event);
  const submitFreeze = (event?: BaseSyntheticEvent) => freezeForm.handleSubmit(async (data) => {
    freezeForm.clearErrors('root');
    const confirmed = await confirm({ title: t('CONFIRM_MEMBERSHIP_FREEZE_TITLE'), message: t('CONFIRM_MEMBERSHIP_FREEZE_MESSAGE'), confirmText: t('CONFIRM_MEMBERSHIP_FREEZE'), type: 'warning' });
    if (!confirmed) return;
    const fingerprint = JSON.stringify(data);
    if (freezeKeyRef.current?.fingerprint !== fingerprint) freezeKeyRef.current = { fingerprint, key: createManagerMembershipLifecycleIdempotencyKey() };
    try { const response = await freezeMutation.mutateAsync({ payload: data, idempotencyKey: freezeKeyRef.current.key }); freezeForm.reset(); freezeKeyRef.current = null; showManagerMembershipLifecycleSuccessToast(response.message, 'manager-plans-freeze-success'); } catch (error: unknown) { mapMembershipLifecycleValidationError(error, new Set<'memberId' | 'freezeFrom' | 'freezeUntil'>(['memberId', 'freezeFrom', 'freezeUntil']), freezeForm.setError, t('TEXT_GENERIC_ERROR')); showManagerMembershipLifecycleErrorToast(error, 'manager-plans-freeze-error', t('TEXT_GENERIC_ERROR')); }
  })(event);
  const handleTabChange = (nextTab: typeof activeTab) => { if (nextTab === activeTab) return; void confirmAndClose(() => setActiveTab(nextTab)); };

  return { plans, activeTab, handleTabChange, overview: resolvedOverview, isPending: overviewQuery.isPending, isError: overviewQuery.isError, error: overviewQuery.error, refetchOverview: overviewQuery.refetch, activateForm, renewForm, freezeForm, memberOptions, planOptions, freezeMemberOptions, formatExpiry, submitActivate, submitRenew, submitFreeze, activateMutation, renewMutation, freezeMutation };
}
