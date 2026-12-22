// DATA FLOW: Modal draft → RHF+Zod validation + invalid focus + confirm + fingerprint-scoped UUIDv4 key → saveExpense.
'use client';
import { useEffect, useState, type FormEventHandler } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldPath } from 'react-hook-form';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureFromManagerMinorUnits';

import { EMPTY_EXPENSE_FORM } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/constants/manager_expense_register_and_reporting_form_defaults.constants';
import { useManagerExpenseRegisterAndReportingLogic } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingLogic';
import { ManagerExpenseValidationError } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingMutations';
import { managerExpensesFormSchema } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/schemas/manager_expense_register_and_reporting_form.schemas';
import type { ExpenseFormValues } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/types/manager_expense_register_and_reporting_form.types';
import { getManagerExpenseRegisterAndReportingErrorMessage } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/manager_expense_register_and_reporting.domain_error';

/** Coordinates the Expense editor RHF+Zod lifecycle, unsaved-changes guard, confirm dialog, and commit-safe invalid focus. */
export function useManagerExpenseRegisterAndReportingForm() {
  const t = useTranslations('MANAGER_EXPENSE_REGISTER_AND_REPORTING');
  const logic = useManagerExpenseRegisterAndReportingLogic();
  const { confirm } = useConfirm();
  const [invalidFocusToken, setInvalidFocusToken] = useState(0);
  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(managerExpensesFormSchema),
    defaultValues: EMPTY_EXPENSE_FORM,
  });

  const { reset: resetForm, formState } = form;

  // EFFECT: Hydrate clean defaults for Add or authoritative minor-unit record values for Edit when modal opens.
  useEffect(() => {
    if (!logic.showModal) return;
    resetForm(
      logic.editId && logic.editData
        ? {
            ...(logic.editData as ExpenseFormValues),
            amount: ManagerInfrastructureFromManagerMinorUnits(logic.editData.amount ?? 0),
          }
        : { ...EMPTY_EXPENSE_FORM, date: new Date().toISOString().split('T')[0] || '' },
    );
  }, [logic.editData, logic.editId, logic.showModal, resetForm]);

  // EFFECT: Scroll and focus the topmost invalid field strictly after React commits validation errors.
  useEffect(() => {
    if (invalidFocusToken === 0) return undefined;
    const rafId = window.requestAnimationFrame(() => {
      const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (!firstInvalid) return;
      if (typeof firstInvalid.scrollIntoView === 'function') {
        firstInvalid.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      firstInvalid.focus();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [invalidFocusToken]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(logic.showModal && formState.isDirty);
  const handleClose = () => {
    void confirmAndClose(() => logic.setShowModal(false));
  };

  const submit: FormEventHandler<HTMLFormElement> = (event) =>
    form.handleSubmit(
      async (values) => {
        const confirmed = await confirm({
          title: logic.editId ? t('CONFIRM_EXPENSE_UPDATE_TITLE') : t('CONFIRM_EXPENSE_TITLE'),
          message: logic.editId ? t('CONFIRM_EXPENSE_UPDATE_MESSAGE') : t('CONFIRM_EXPENSE_MESSAGE'),
          confirmText: logic.editId ? t('CONFIRM_EXPENSE_UPDATE') : t('CONFIRM_EXPENSE_SAVE'),
          cancelText: t('KEEP_EDITING'),
          type: 'warning',
        });
        if (!confirmed) return;
        try {
          form.clearErrors('root');
          await logic.saveExpense(values);
        } catch (error: unknown) {
          if (error instanceof ManagerExpenseValidationError && error.validationErrors?.length) {
            for (const item of error.validationErrors) {
              form.setError(item.field as FieldPath<ExpenseFormValues>, { type: 'server', message: item.message });
            }
          }
          form.setError('root', {
            type: 'server',
            message: getManagerExpenseRegisterAndReportingErrorMessage(error, t('TEXT_GENERIC_ERROR')),
          });
        }
      },
      () => {
        setInvalidFocusToken((prev) => prev + 1);
      },
    )(event);

  return { ...logic, form, handleClose, submit };
}
