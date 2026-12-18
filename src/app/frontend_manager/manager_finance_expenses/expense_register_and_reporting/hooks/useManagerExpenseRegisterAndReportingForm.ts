// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useEffect, useRef, type FormEventHandler } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldPath } from 'react-hook-form';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureFromManagerMinorUnits';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';

import { EMPTY_EXPENSE_FORM } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/constants/manager_expense_register_and_reporting_form_defaults.constants';
import { useManagerExpenseRegisterAndReportingLogic } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingLogic';
import { ManagerExpenseValidationError } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingMutations';
import { managerExpensesFormSchema } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/schemas/manager_expense_register_and_reporting_form.schemas';
import type { ExpenseFormValues } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/types/manager_expense_register_and_reporting_form.types';

/**
 * @description Coordinates the Expense editor RHF+Zod form lifecycle, unsaved-changes guard, confirmation modal, and idempotency key reuse.
 * @dependencies Uses useManagerExpenseRegisterAndReportingLogic, ManagerConfirmProvider, useManagerInfrastructureUnsavedChangesGuard, and unit converters.
 * @edge-case Preserves stable Idempotency-Key across failed retries until saveExpense succeeds.
 */
export function useManagerExpenseRegisterAndReportingForm() {
  const t = useTranslations('MANAGER_EXPENSE_REGISTER_AND_REPORTING');
  const logic = useManagerExpenseRegisterAndReportingLogic();
  const { confirm } = useConfirm();
  const idempotencyKeyRef = useRef<string | null>(null);
  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(managerExpensesFormSchema),
    defaultValues: EMPTY_EXPENSE_FORM,
  });

  const { reset: resetForm, formState } = form;

  // EFFECT: Hydrate expense editor fields whenever modal opens or edit target changes.
  useEffect(() => {
    if (logic.showModal) {
      resetForm(
        logic.editData
          ? {
              ...(logic.editData as ExpenseFormValues),
              amount: ManagerInfrastructureFromManagerMinorUnits(logic.editData.amount ?? 0),
            }
          : { ...EMPTY_EXPENSE_FORM, date: new Date().toISOString().split('T')[0] || '' },
      );
    }
  }, [logic.editData, logic.showModal, resetForm]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(logic.showModal && formState.isDirty);
  const handleClose = () => {
    void confirmAndClose(() => logic.setShowModal(false));
  };

  const submit: FormEventHandler<HTMLFormElement> = (event) => {
    return form.handleSubmit(async (values) => {
      const confirmed = await confirm({
        title: logic.editId ? t('CONFIRM_EXPENSE_UPDATE_TITLE') : t('CONFIRM_EXPENSE_TITLE'),
        message: logic.editId ? t('CONFIRM_EXPENSE_UPDATE_MESSAGE') : t('CONFIRM_EXPENSE_MESSAGE'),
        confirmText: logic.editId ? t('CONFIRM_EXPENSE_UPDATE') : t('CONFIRM_EXPENSE_SAVE'),
        cancelText: t('KEEP_EDITING'),
        type: 'warning',
      });
      if (!confirmed) return;
      idempotencyKeyRef.current ??= ManagerInfrastructureIdempotency();
      try {
        form.clearErrors('root');
        await logic.saveExpense(values, idempotencyKeyRef.current);
        idempotencyKeyRef.current = null;
      } catch (error: unknown) {
        if (error instanceof ManagerExpenseValidationError && error.validationErrors?.length) {
          for (const item of error.validationErrors) {
            form.setError(item.field as FieldPath<ExpenseFormValues>, { type: 'server', message: item.message });
          }
        }
        form.setError('root', {
          type: 'server',
          message: ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')),
        });
      }
    })(event);
  };

  return { ...logic, form, handleClose, submit };
}
