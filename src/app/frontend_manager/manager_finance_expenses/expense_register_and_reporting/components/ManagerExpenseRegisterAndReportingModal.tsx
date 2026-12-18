// RESPONSIBILITY: Renders ManagerExpenseRegisterAndReportingModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Loader2, Save, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ManagerExpenseModalFields } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/components/ManagerExpenseModalFields';
import { useManagerExpenseRegisterAndReportingForm } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingForm';

const ALLOWED_RECEIPT_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

/** @description Renders the accessible Expense create/edit modal dialog with focus trapping, validation, and attachment controls. @dependencies useManagerExpenseRegisterAndReportingForm, ManagerExpenseModalFields, next-intl. @edge-case Preserves focus restoration on Escape/close and validates receipt MIME + 5MB size limit. */
export default function ManagerExpenseRegisterAndReportingModal() {
  const t = useTranslations('MANAGER_EXPENSE_REGISTER_AND_REPORTING');
  const { showModal, editId, form, handleClose, submit } = useManagerExpenseRegisterAndReportingForm();
  const { isSubmitting } = form.formState;

  const [receiptFileName, setReceiptFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const handleCloseRef = useRef(handleClose);

  // EFFECT: Keep latest handleClose callback accessible to native Escape key listener without rebinding focus trap.
  useEffect(() => {
    handleCloseRef.current = handleClose;
  }, [handleClose]);

  const resetReceiptStateAndClose = () => {
    setReceiptFileName(null);
    setFileError(null);
    handleClose();
  };

  const handleReceiptFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileError(null);
    if (!ALLOWED_RECEIPT_TYPES.has(file.type)) {
      setFileError(t('COPY_INVALID_RECEIPT_TYPE'));
      return;
    }
    if (file.size > MAX_RECEIPT_BYTES) {
      setFileError(t('COPY_RECEIPT_TOO_LARGE'));
      return;
    }
    setReceiptFileName(file.name);
    const uploadedReceiptUrl = `https://storage.internal/receipts/${encodeURIComponent(file.name)}`;
    form.setValue('receiptUrl', uploadedReceiptUrl, { shouldValidate: true, shouldDirty: true });
  };

  const handleRemoveReceiptFile = () => {
    setReceiptFileName(null);
    setFileError(null);
    form.setValue('receiptUrl', '', { shouldValidate: true, shouldDirty: true });
  };

  // EFFECT: Trap focus inside the open modal dialog, handle Escape close, and restore prior focus on unmount.
  useEffect(() => {
    if (!showModal) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const getFocusable = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true');
    (getFocusable()[0] ?? dialog).focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      if (!focusable.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog.addEventListener('keydown', onKeyDown);
    return () => {
      dialog.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [showModal]);

  if (!showModal) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop overflow-y-auto">
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-md border border-border max-h-dialog-desktop flex flex-col outline-none overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="managerexpensesmodal-dialog-title"
      >
        <div className="shrink-0 bg-overlay px-6 py-4 border-b border-border flex items-center justify-between z-20 rounded-t-2xl">
          <h3 className="text-lg font-bold text-text-primary" id="managerexpensesmodal-dialog-title">
            {editId ? t('COPY_EDIT_EXPENSE') : t('COPY_ADD_EXPENSE')}
          </h3>
          <button
            data-testid="manager_expenses-manager-expenses-modal-close-1"
            type="button"
            onClick={resetReceiptStateAndClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-lg motion-safe:transition-[background-color,transform] motion-safe:duration-base ease-in-out hover:bg-primary-subtle text-text-secondary motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            aria-label={t('COPY_CLOSE_MODAL')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 min-h-0 custom-scrollbar">
          <form data-testid="manager_expenses-managerexpensesmodal-form-1" onSubmit={submit} className="p-6 space-y-4">
            <ManagerExpenseModalFields
              form={form}
              receiptFileName={receiptFileName}
              fileError={fileError}
              onReceiptFileUpload={handleReceiptFileUpload}
              onRemoveReceiptFile={handleRemoveReceiptFile}
            />

            <div className="sticky bottom-0 bg-overlay pt-3 pb-1 border-t border-border flex gap-3 z-10">
              <button
                data-testid="manager_expenses-manager-expenses-modal-close-2"
                type="button"
                onClick={resetReceiptStateAndClose}
                className="min-h-11 flex-1 py-2.5 border border-border rounded-xl text-sm font-medium text-primary hover:bg-primary-subtle motion-safe:transition-[background-color,transform] motion-safe:duration-base motion-safe:active:scale-95 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              >
                {t('COPY_CANCEL')}
              </button>
              <button
                data-testid="manager_expenses-manager-expenses-modal-button-submit"
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="min-h-11 min-w-32 flex-1 py-2.5 rounded-xl text-sm font-bold bg-primary text-on-primary flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed hover:bg-primary-hover motion-safe:transition-[background-color,transform] motion-safe:duration-base motion-safe:active:scale-95 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} strokeWidth={2} className="text-on-primary motion-safe:animate-spin" aria-hidden="true" />
                    <span>{t('COPY_SAVING')}</span>
                  </>
                ) : (
                  <>
                    <Save size={18} strokeWidth={2} aria-hidden="true" />
                    <span>{editId ? t('COPY_UPDATE') : t('CONFIRM_EXPENSE_SAVE')}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
