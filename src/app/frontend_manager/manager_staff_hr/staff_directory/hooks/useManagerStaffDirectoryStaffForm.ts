// DATA FLOW: Modal UI state → RHF/Zod staff draft → saveStaff mutation callback → close/reset.
'use client';

import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldErrors } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureFromManagerMinorUnits';
import { EMPTY_STAFF } from '@/app/frontend_manager/manager_staff_hr/staff_directory/constants/manager_staff_payroll_and_attendance_form_defaults.constants';
import { useManagerStaffDirectoryContext } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryUIState';
import { managerHrStaffFormSchema } from '@/app/frontend_manager/manager_staff_hr/staff_directory/schemas/manager_staff_payroll_and_attendance_staff_form.schemas';
import type { StaffFormInput, StaffFormValues } from '@/app/frontend_manager/manager_staff_hr/staff_directory/types/manager_staff_payroll_and_attendance_form.types';
import { getManagerStaffDirectoryErrorMessage } from '@/app/frontend_manager/manager_staff_hr/staff_directory/utils/ManagerStaffDirectoryErrorMessage';

const STAFF_FIELD_TARGETS: Array<{ field: keyof StaffFormInput; selector: string }> = [
  { field: 'name', selector: '#manager-staff-directory-field-name' },
  { field: 'email', selector: '#manager-staff-directory-field-email' },
  { field: 'phone', selector: '#manager-staff-directory-field-phone' },
  { field: 'salary', selector: '#manager-staff-directory-field-salary' },
  { field: 'role', selector: '#manager-staff-directory-role' },
  { field: 'gender', selector: '#manager-staff-directory-gender' },
  { field: 'joinDate', selector: '#manager-staff-directory-join-date' },
  { field: 'temporaryPassword', selector: '#manager-staff-directory-temporary-password' },
  { field: 'bankAccountNumber', selector: '#manager-staff-directory-account-number' },
  { field: 'ifscCode', selector: '#manager-staff-directory-ifsc-code' },
  { field: 'panNumber', selector: '#manager-staff-directory-pan-number' },
  { field: 'emergencyContactPhone', selector: '#manager-staff-directory-emergency-phone' },
];

function focusFirstInvalidStaffField(fieldErrors: FieldErrors<StaffFormInput>): void {
  if (typeof document === 'undefined') return;
  for (const target of STAFF_FIELD_TARGETS) {
    if (!fieldErrors[target.field]) continue;
    const el = document.querySelector<HTMLElement>(target.selector);
    if (el) {
      el.scrollIntoView?.({ block: 'center' });
      el.focus?.();
    }
    break;
  }
}

/**
 * @description Coordinates staff editor RHF+Zod lifecycle, invalid-field focus, dirty exit guard, and safe root error display.
 */
export function useManagerStaffPayrollAndAttendanceStaffForm() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const { showModal, setShowModal, editId, editData, saveStaff, saving, clearSaveIntentKey } = useManagerStaffDirectoryContext();
  const form = useForm<StaffFormInput, unknown, StaffFormValues>({
    resolver: zodResolver(managerHrStaffFormSchema),
    defaultValues: EMPTY_STAFF,
  });

  // EFFECT: Hydrate or clear modal form when opening/editing a staff record.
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
  const submit = form.handleSubmit(
    async (values) => {
      try {
        await saveStaff(values);
        form.reset(values);
      } catch (error) {
        form.setError('root', { message: getManagerStaffDirectoryErrorMessage(error, t('TEXT_GENERIC_ERROR')) });
      }
    },
    (fieldErrors) => {
      focusFirstInvalidStaffField(fieldErrors);
    },
  );
  return { showModal, editId, saving, form, handleClose, submit };
}
