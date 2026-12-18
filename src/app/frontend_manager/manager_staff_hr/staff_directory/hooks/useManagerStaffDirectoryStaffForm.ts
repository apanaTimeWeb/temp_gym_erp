// DATA FLOW: Owning module inputs → this hook state/derived result → consuming module-owned components.
'use client';
import { useEffect } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureFromManagerMinorUnits';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';

import { EMPTY_STAFF } from '@/app/frontend_manager/manager_staff_hr/staff_directory/constants/manager_staff_payroll_and_attendance_form_defaults.constants';
import { useManagerStaffDirectoryContext } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryUIState';
import { managerHrStaffFormSchema } from '@/app/frontend_manager/manager_staff_hr/staff_directory/schemas/manager_staff_payroll_and_attendance_staff_form.schemas';
import type { StaffFormInput, StaffFormValues } from '@/app/frontend_manager/manager_staff_hr/staff_directory/types/manager_staff_payroll_and_attendance_form.types';


/** Coordinates staff editor lifecycle independently of the modal rendering tree. */
/**
 * @description Coordinates hr feature state and its documented UI/API boundary through useManagerStaffPayrollAndAttendanceStaffForm.
 * @dependencies Uses useManagerStaffPayrollAndAttendanceLogic, ManagerStaffPayrollAndAttendanceStaffFormSchema, ManagerStaffPayrollAndAttendanceFormTypes, ManagerInfrastructureToManagerMinorUnits and ManagerInfrastructureFromManagerMinorUnits.
 * @edge-case preserves documented empty, retry, and boundary states for this module.
 */
/** @description Module-owned custom hook for the owning Manager feature. @dependencies Uses documented module state/API infrastructure only. @edge-case Preserves loading, empty, error, retry, and permission-sensitive behavior defined by the feature contract. */
// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
/**
 * @description useManagerStaffPayrollAndAttendanceStaffForm owns the hr feature-level flow described by the module contract.
 * @dependencies Uses feature-owned APIs, query keys, schemas, types, constants, stores, and approved global infrastructure only.
 * @edge-case Preserves loading, empty, error, retry, cancellation, permission, and direct-URL behavior documented for this flow.
 */
export function useManagerStaffPayrollAndAttendanceStaffForm() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const { showModal, setShowModal, editId, editData, saveStaff, saving, clearSaveIntentKey } = useManagerStaffDirectoryContext();
  const form = useForm<StaffFormInput, unknown, StaffFormValues>({ resolver: zodResolver(managerHrStaffFormSchema), defaultValues: EMPTY_STAFF });
// EFFECT: Effect lifecycle and dependency list are intentionally scoped to values that control this side effect.
  useEffect(() => {
    clearSaveIntentKey?.();
    if (!showModal) return;
    const source = (editData as Partial<StaffFormValues> | null) ?? {};
    const normalizedPhone = source.phone ? source.phone.replace(/[\s-+]/g, '').slice(-10) : '';
    const rawGender = String(source.gender || '').toUpperCase();
    const normalizedGender = (['MALE', 'FEMALE', 'OTHER'].includes(rawGender) ? rawGender : 'MALE') as StaffFormValues['gender'];
    form.reset({
      ...EMPTY_STAFF,
      ...source,
      ...(normalizedPhone ? { phone: normalizedPhone } : {}),
      ...(source.gender ? { gender: normalizedGender } : {}),
      salary: source.salary === undefined ? 0 : ManagerInfrastructureFromManagerMinorUnits(Number(source.salary)),
      advanceSalary: source.advanceSalary === undefined ? 0 : ManagerInfrastructureFromManagerMinorUnits(Number(source.advanceSalary)),
      joinDate: (() => {
        const parsed = source.joinDate ? new Date(source.joinDate) : new Date(NaN);
        return Number.isNaN(parsed.getTime()) ? EMPTY_STAFF.joinDate : parsed.toISOString().slice(0, 10);
      })(),
    });
  }, [clearSaveIntentKey, editData, form, showModal]);
  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(showModal && form.formState.isDirty);
  const handleClose = () => {
    if (saving || form.formState.isSubmitting) return;
    void confirmAndClose(() => setShowModal(false));
  };
  const submit = form.handleSubmit(async (values) => {
    try {
      await saveStaff(values);
      form.reset(values);
    } catch (error) {
      form.setError('root', { message: ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')) });
    }
  });
  return { showModal, editId, saving, form, handleClose, submit };
}
