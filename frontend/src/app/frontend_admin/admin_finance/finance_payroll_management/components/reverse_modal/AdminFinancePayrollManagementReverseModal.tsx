"use client";
// RESPONSIBILITY: Renders a portaled compensating payroll reversal modal for full or partial reversals with audit reason.
// DATA FLOW: reverseModal UI state -> AdminFinancePayrollManagementReverseModal -> reversePayroll mutation -> cache invalidation.

import { useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, RotateCcw, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE } from '@/app/frontend_admin/admin_finance/finance_payroll_management/constants/AdminFinancePayrollManagementConstants';
import { useAdminFinancePayrollManagementDialogFocus } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementDialogFocus';
import { useAdminFinancePayrollManagementUnsavedChangesGuard } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementUnsavedChangesGuard';
import { useAdminFinancePayrollManagementViewModel } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementViewModel';
import type { FinancePayrollReverseModalState } from '@/app/frontend_admin/admin_finance/finance_payroll_management/types/AdminFinancePayrollManagementTypes';
import { AdminFinancePayrollManagementFromMinorUnits } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementCurrencyUnits';
import { AdminFinancePayrollManagementFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementFormatCurrency';

function ReverseModalBody({
  modal,
  onClose,
  onReverse,
  saving,
}: {
  modal: FinancePayrollReverseModalState;
  onClose: () => void;
  onReverse: (id: string, reason: string, amountMajor?: number) => Promise<void | boolean>;
  saving: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations();
  const maxMajor = AdminFinancePayrollManagementFromMinorUnits(modal.paidAmount);
  const currency = modal.currency ?? ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE;
  const [amountInput, setAmountInput] = useState(String(maxMajor));
  const [reason, setReason] = useState('');
  const [errorText, setErrorText] = useState('');
  const [invalidField, setInvalidField] = useState<'amount' | 'reason' | null>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const isDirty = amountInput !== String(maxMajor) || reason.trim().length > 0;
  const { confirmDiscardIfDirty } = useAdminFinancePayrollManagementUnsavedChangesGuard(isDirty);

  const handleClose = async () => {
    if (await confirmDiscardIfDirty()) onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(amountInput);
    const trimmedReason = reason.trim();
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > maxMajor) {
      setInvalidField('amount');
      setErrorText(t('hr.admin_hr_reverse_modal.validationAmount'));
      amountRef.current?.focus();
      return;
    }
    if (trimmedReason.length < 3) {
      setInvalidField('reason');
      setErrorText(t('hr.admin_hr_reverse_modal.validationReason'));
      reasonRef.current?.focus();
      return;
    }
    setInvalidField(null);
    setErrorText('');
    const ok = await onReverse(
      modal.payrollId,
      trimmedReason,
      parsed === maxMajor ? undefined : parsed,
    );
    if (ok) onClose();
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="p-4 sm:p-6 space-y-4">
      <div className="p-4 rounded-xl bg-surface-hover border border-border">
        <p className="text-sm text-secondary mb-1">
          {t('hr.admin_hr_payment_modal.text_4f15794d3f')}{' '}
          <strong className="text-text-primary">{modal.staffName}</strong>
        </p>
        <p className="text-sm text-secondary">
          {t('hr.admin_hr_reverse_modal.paidLabel')}{' '}
          <strong className="text-success-text font-bold tabular-nums">
            {AdminFinancePayrollManagementFormatCurrency(modal.paidAmount, currency, locale)}
          </strong>
        </p>
      </div>
      <div>
        <div className="flex justify-between items-center mb-1.5 gap-2">
          <label htmlFor="admin_hr-reverse-amount" className="text-xs font-semibold text-secondary uppercase">
            {t('hr.admin_hr_reverse_modal.amountLabel')}
          </label>
          <button
            type="button"
            onClick={() => setAmountInput(String(maxMajor))}
            className="min-h-11 px-2 text-xs font-bold text-text-primary hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
            data-testid="admin_hr-reverse-modal-fill-full"
          >
            {t('hr.admin_hr_reverse_modal.reverseFull')}
          </button>
        </div>
        <div className="relative">
          <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none">
            <span className="text-xs font-semibold text-secondary" aria-hidden="true">{currency}</span>
          </div>
          <input
            ref={amountRef}
            id="admin_hr-reverse-amount"
            type="number"
            min="0.01"
            step="0.01"
            max={maxMajor}
            value={amountInput}
            aria-invalid={invalidField === 'amount'}
            aria-describedby={invalidField === 'amount' ? 'admin_hr-reverse-error' : undefined}
            onChange={(e) => setAmountInput(e.target.value)}
            className="w-full min-h-11 ps-12 pe-4 py-2.5 bg-input border border-border-input rounded-xl text-sm tabular-nums text-text-primary focus-visible:outline-none focus-visible:border-focus focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="admin_hr-reverse-modal-amount"
          />
        </div>
      </div>
      <div>
        <label htmlFor="admin_hr-reverse-reason" className="block text-xs font-semibold text-secondary uppercase mb-1.5">
          {t('hr.admin_hr_reverse_modal.reasonLabel')}
        </label>
        <textarea
          ref={reasonRef}
          id="admin_hr-reverse-reason"
          rows={3}
          maxLength={300}
          value={reason}
          aria-invalid={invalidField === 'reason'}
          aria-describedby={invalidField === 'reason' ? 'admin_hr-reverse-error' : undefined}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t('hr.admin_hr_reverse_modal.reasonPlaceholder')}
          className="w-full px-3 py-2.5 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:border-focus focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="admin_hr-reverse-modal-reason"
        />
      </div>
      {errorText && (
        <p id="admin_hr-reverse-error" role="alert" className="text-xs text-danger-text bg-danger-bg border border-danger rounded-lg px-3 py-2">
          {errorText}
        </p>
      )}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
        <button
          type="button"
          onClick={() => void handleClose()}
          className="min-h-11 px-4 py-2 text-sm font-semibold text-secondary bg-surface-hover rounded-xl hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('hr.admin_hr_payroll_modal.text_77dfd2135f')}
        </button>
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2 bg-danger text-on-danger text-sm font-bold rounded-xl hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="admin_hr-reverse-modal-submit"
        >
          {saving ? (
            <>
              <Loader2 size={16} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
              {t('hr.admin_hr_reverse_modal.submitting')}
            </>
          ) : (
            t('hr.admin_hr_reverse_modal.confirm')
          )}
        </button>
      </div>
    </form>
  );
}

export default function AdminFinancePayrollManagementReverseModal() {
  const t = useTranslations();
  const { reverseModal, setReverseModal, reversePayroll, saving } = useAdminFinancePayrollManagementViewModel();
  const dialogRef = useRef<HTMLDivElement>(null);

  useAdminFinancePayrollManagementDialogFocus(Boolean(reverseModal), dialogRef, () => setReverseModal(null));

  if (!reverseModal || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={dialogRef}
      data-admin-dialog="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-hr-reverse-title"
      tabIndex={-1}
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto"
      data-testid="admin_hr-reverse-modal"
    >
      <div className="my-auto bg-floating backdrop-blur-xl rounded-2xl shadow-dialog w-full max-w-md flex flex-col overflow-hidden border border-border">
        <div className="p-4 sm:p-5 flex justify-between items-center border-b border-border shrink-0 bg-overlay">
          <h2 id="admin-hr-reverse-title" className="font-bold text-text-primary flex items-center gap-2">
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" className="text-danger-text" />
            {t('hr.admin_hr_reverse_modal.title')}
          </h2>
          <button
            type="button"
            onClick={() => setReverseModal(null)}
            aria-label={t('hr.admin_hr_payroll_modal.text_77dfd2135f')}
            className="min-h-11 min-w-11 p-1.5 inline-flex items-center justify-center text-secondary hover:text-primary-text hover:bg-surface-hover rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="admin_hr-reverse-modal-close"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <ReverseModalBody
          key={`${reverseModal.payrollId}:${reverseModal.paidAmount}`}
          modal={reverseModal}
          onClose={() => setReverseModal(null)}
          onReverse={reversePayroll}
          saving={saving}
        />
      </div>
    </div>,
    document.body,
  );
}
