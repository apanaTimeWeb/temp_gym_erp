// DATA FLOW: PT options props → RHF/Zod draft → assignment callback → PT UI.
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldErrors } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { managerPtAssignmentSchema } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/schemas/manager_pt_assignments_assignment.schemas';
import type { ManagerPtAssignmentsAssignmentFormValues } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/schemas/manager_pt_assignments_assignment.schemas';
import type { ManagerPtAssignmentsAssignmentFormProps } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments_assignment_form.types';
import { getManagerPtAssignmentsErrorMessage } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsErrorToast';

const ASSIGNMENT_FIELD_TARGETS: Array<{
  field: keyof ManagerPtAssignmentsAssignmentFormValues;
  selector: string;
}> = [
  { field: 'memberId', selector: '#manager-pt-member-id' },
  { field: 'trainerId', selector: '[data-testid="manager_pt-managerptassignmentform-managersearchabledropdown-1"]' },
  { field: 'packageId', selector: '[data-testid="manager_pt-managerptassignmentform-managersearchabledropdown-2"]' },
  { field: 'startDate', selector: '[data-testid="manager_pt-manager-pt-main-input-date"]' },
];

function focusFirstInvalidAssignmentField(errors: FieldErrors<ManagerPtAssignmentsAssignmentFormValues>): void {
  if (typeof document === 'undefined') return;
  for (const target of ASSIGNMENT_FIELD_TARGETS) {
    if (!errors[target.field]) continue;
    const element = document.querySelector<HTMLElement>(target.selector);
    if (element) {
      element.scrollIntoView?.({ block: 'center' });
      element.focus?.();
    }
    break;
  }
}

/**
 * @description Coordinates PT assignment form lifecycle, validation, invalid-field focus, submission, reset, and dirty-state protection.
 * @dependencies Uses RHF, Zod, useManagerInfrastructureUnsavedChangesGuard, and local error helper.
 * @edge-case Preserves draft state when submission fails and focuses the topmost invalid control on client validation failure.
 */
export function useManagerPtAssignmentsAssignmentForm(props: ManagerPtAssignmentsAssignmentFormProps) {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');
  const form = useForm<ManagerPtAssignmentsAssignmentFormValues>({
    resolver: zodResolver(managerPtAssignmentSchema),
    defaultValues: { memberId: '', trainerId: '', packageId: '', startDate: '' },
  });
  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(props.open && form.formState.isDirty);
  const handleClose = () => {
    if (props.saving || form.formState.isSubmitting) return;
    void confirmAndClose(props.onClose);
  };
  const submit = form.handleSubmit(
    async (values) => {
      try {
        await props.onSubmit(values);
        form.reset();
      } catch (error) {
        form.setError('root', { message: getManagerPtAssignmentsErrorMessage(error, t('TEXT_GENERIC_ERROR')) });
      }
    },
    (fieldErrors) => {
      focusFirstInvalidAssignmentField(fieldErrors);
    },
  );
  return { form, handleClose, submit };
}
