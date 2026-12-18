"use client";
// RESPONSIBILITY: Owns React Hook Form state, validation lifecycle, unsaved-change protection, and draft synchronization for AdminPlansModal.
// DATA FLOW: Feature store draft → React Hook Form → Zod validation → AdminPlansLogic mutation → TanStack Query invalidation.

import { useCallback, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { PlanFormValues, PlansContextType } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/types/AdminBillingPlansCatalogTypes';
import { useAdminPlansStore } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/state/useAdminBillingPlansCatalogStore';
import { useAdminPlansUnsavedChangesGuard } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/hooks/useAdminBillingPlansCatalogUnsavedChangesGuard';
import { planFormSchema } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/schemas/AdminBillingPlansCatalogSchemas';
import { EMPTY_PLAN_FORM } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/constants/admin_billing_plans_catalog.constants';
import { applyAdminBillingPlansCatalogApiValidationErrors } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/utils/AdminBillingPlansCatalogApiResponse';

/** Owns the plan modal form lifecycle and exposes view-ready validation state. */
export function useAdminPlansModalForm(logic: Pick<PlansContextType, 'savePlan' | 'saving' | 'clearIntentKey'>) {
  const { savePlan, saving, clearIntentKey } = logic;
  const { showModal, setShowModal, editId, form: storeForm } = useAdminPlansStore();
  const { register, handleSubmit, reset, control, getValues, setError, setFocus, formState: { errors, isDirty } } = useForm<PlanFormValues>({
    resolver: zodResolver(planFormSchema),
    defaultValues: storeForm ?? EMPTY_PLAN_FORM,
    shouldFocusError: true,
  });
  const { confirmDiscardIfDirty } = useAdminPlansUnsavedChangesGuard(isDirty);

  useEffect(() => {
    if (showModal) reset(storeForm ?? EMPTY_PLAN_FORM);
  }, [reset, showModal, storeForm]);

  const handleClose = useCallback(async () => {
    if (saving) return;
    if (!(await confirmDiscardIfDirty())) return;
    if (!saving) clearIntentKey(editId ? `update-plan:${editId}` : 'create-plan');
    setShowModal(false);
  }, [clearIntentKey, confirmDiscardIfDirty, editId, saving, setShowModal]);

  const savePlanWithValidation = useCallback((data: PlanFormValues) => {
    return savePlan(data, (error) => {
      if (applyAdminBillingPlansCatalogApiValidationErrors(error, getValues(), setError)) {
        const firstField = (error as { validationErrors?: Array<{ field: string }> })?.validationErrors?.[0]?.field;
        if (firstField && Object.prototype.hasOwnProperty.call(getValues(), firstField)) {
          setFocus(firstField as keyof PlanFormValues);
        }
      }
    });
  }, [getValues, savePlan, setError, setFocus]);

  return { showModal, setShowModal, editId, saving, register, handleSubmit, reset, control, errors, handleClose, savePlan: savePlanWithValidation };
}
