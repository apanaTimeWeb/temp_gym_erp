// RESPONSIBILITY: Renders PENDING-only approve/reject action buttons for finance_expenses rows (matches backend DECIDABLE_EXPENSE_STATUSES).
// DATA FLOW: expense row status + pending id -> AdminFinanceExpensesStatusActions -> localized accessible action triggers.
'use client';

import { Check, Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminFinanceExpensesStatusActionsProps {
  readonly expenseId: string;
  readonly status: string | undefined;
  readonly busy: boolean;
  readonly onDecide: (expenseId: string, action: 'approve' | 'reject') => void;
}

export default function AdminFinanceExpensesStatusActions({
  expenseId,
  status,
  busy,
  onDecide,
}: AdminFinanceExpensesStatusActionsProps) {
  const t = useTranslations('admin_finance_expenses.expensesTable');
  // Backend strictly allows transitions from PENDING only (DRAFT cannot be approved/rejected directly).
  if (!status || status.toUpperCase() !== 'PENDING') {
    return <span className="text-xs text-secondary">—</span>;
  }
  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        disabled={busy}
        onClick={() => onDecide(expenseId, 'approve')}
        data-testid={`expense-approve-${expenseId}`}
        aria-label={t('approveAria')}
        className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-success px-3 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        {busy ? (
          <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
        ) : (
          <Check size={16} strokeWidth={2} aria-hidden="true" />
        )}
        {t('approve')}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => onDecide(expenseId, 'reject')}
        data-testid={`expense-reject-${expenseId}`}
        aria-label={t('rejectAria')}
        className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-danger bg-danger-bg px-3 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        <X size={16} strokeWidth={2} aria-hidden="true" />
        {t('reject')}
      </button>
    </div>
  );
}
