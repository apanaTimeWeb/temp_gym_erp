// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useEffect } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import type { FieldErrors } from 'react-hook-form';
import { useForm } from 'react-hook-form';

const DIET_FIELD_ORDER: readonly (keyof DietFormInput)[] = ['name', 'goal', 'calories', 'protein', 'carbs', 'fats', 'description', 'meals'];
const DIET_FIELD_IDS: Record<keyof DietFormInput, string> = {
  name: 'manager-library-diet-name',
  goal: 'manager-library-diet-goal',
  calories: 'manager-library-diet-calories',
  protein: 'manager-library-diet-protein',
  carbs: 'manager-library-diet-carbs',
  fats: 'manager-library-diet-fats',
  description: 'manager-library-diet-description',
  meals: 'manager-library-diet-meals',
};

function focusFirstInvalidDietField(fieldErrors: FieldErrors<DietFormInput>): void {
  const firstKey = DIET_FIELD_ORDER.find((key) => Boolean(fieldErrors[key]));
  if (!firstKey || typeof document === 'undefined') return;
  const element = document.getElementById(DIET_FIELD_IDS[firstKey]);
  if (!element) return;
  element.scrollIntoView?.({ block: 'center' });
  element.focus?.();
}

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/hooks/useManagerLibraryDietPlansLocalUnsavedChangesGuard';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/utils/ManagerLibraryDietPlansLocalGetErrorMessage';

import { EMPTY_DIET_FORM } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/constants/manager_library_diet_plans_diet_form_defaults.constants';
import { useManagerLibraryDietPlansLogic } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/hooks/useManagerLibraryDietPlansLogic';
import { managerLibraryDietFormSchema } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/schemas/manager_library_diet_plans_diet_form.schemas';
import type { DietFormInput, DietFormValues } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/types/manager_library_diet_plans_diet_form.types';


/** Coordinates the diet form lifecycle and converts the editor text representation into the API meal array. */
/**
 * @description Coordinates library feature state and its documented UI/API boundary through useManagerLibraryDietPlansDietForm.
 * @dependencies Uses useManagerLibraryDietPlansLogic, ManagerLibraryDietPlansDietFormSchema, ManagerLibraryDietPlansDietFormTypes, ManagerUnsavedChangesGuard.
 * @edge-case preserves documented empty, retry, and boundary states for this module.
 */
/** @description Module-owned custom hook for the owning Manager feature. @dependencies Uses documented module state/API infrastructure only. @edge-case Preserves loading, empty, error, retry, and permission-sensitive behavior defined by the feature contract. */
// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
/**
 * @description useManagerLibraryDietPlansDietForm owns the library feature-level flow described by the module contract.
 * @dependencies Uses feature-owned APIs, query keys, schemas, types, constants, stores, and approved global infrastructure only.
 * @edge-case Preserves loading, empty, error, retry, cancellation, permission, and direct-URL behavior documented for this flow.
 */
export function useManagerLibraryDietPlansDietForm() {
  const t = useTranslations('MANAGER_LIBRARY_DIET_PLANS');
  const { showDietModal, setShowDietModal, editDietId, editDietData, saving, saveDietPlan, clearDietIntentKey } = useManagerLibraryDietPlansLogic();
  const form = useForm<DietFormInput, unknown, DietFormValues>({ resolver: zodResolver(managerLibraryDietFormSchema), defaultValues: EMPTY_DIET_FORM });

// EFFECT: Effect lifecycle and dependency list are intentionally scoped to values that control this side effect.
  useEffect(() => {
    clearDietIntentKey?.();
    if (!showDietModal) return;
    const mealsText = editDietData?.meals?.map((meal: unknown) => {
      if (typeof meal === 'string') return meal;
      if (typeof meal === 'object' && meal !== null) {
        const record = meal as { time?: unknown; name?: unknown };
        return [record.time, record.name].filter((value): value is string => typeof value === 'string' && value.length > 0).join(': ');
      }
      return '';
    }).join('\n') ?? '';
    form.reset(editDietData ? {
      name: editDietData.name, goal: editDietData.goal, calories: editDietData.calories, protein: editDietData.protein,
      carbs: editDietData.carbs, fats: editDietData.fats, description: editDietData.description ?? '', meals: mealsText,
    } : EMPTY_DIET_FORM);
  }, [clearDietIntentKey, editDietData, form, showDietModal]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(showDietModal && form.formState.isDirty);
  const handleClose = () => {
    if (saving || form.formState.isSubmitting) return;
    void confirmAndClose(() => setShowDietModal(false));
  };
  const submit = form.handleSubmit(async (values) => {
    const meals = values.meals?.split(/\r?\n/).map((meal: string) => meal.trim()).filter(Boolean) ?? [];
    try {
      await saveDietPlan({ ...values, meals });
      form.reset(values);
    } catch (error) {
      form.setError('root', { message: ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')) });
    }
  }, focusFirstInvalidDietField);

  return { form, showDietModal, editDietId, saving, handleClose, submit };
}
