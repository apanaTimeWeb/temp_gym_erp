// RESPONSIBILITY: Renders a sales-overview-local status or alert message with severity styling and a caller-owned dismiss action; it does not persist notifications or perform sales workflows.
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { ManagerToastType } from '@/app/frontend_manager/manager_sales_billing/sales_overview/types/ManagerSalesOverviewLocalToastTypes';

type ManagerLocalToastProps = { message: string; type: ManagerToastType; onClose: () => void; 'data-testid'?: string };
const tone: Record<ManagerToastType, string> = { success: 'border-success bg-success-bg text-text-primary', error: 'border-danger bg-danger-bg text-text-primary', warning: 'border-warning bg-warning-bg text-text-primary', info: 'border-info bg-info-bg text-text-primary' };
export default function ManagerSalesOverviewLocalToast({ message, type, onClose, 'data-testid': testId }: ManagerLocalToastProps) {
  const t = useTranslations('MANAGER_SALES_OVERVIEW');
  if (!message.trim()) return null;
  return (
    <div data-testid={testId} role={type === 'error' ? 'alert' : 'status'} aria-live={type === 'error' ? 'assertive' : 'polite'} className={`flex items-center justify-between gap-3 rounded-md border p-3 text-sm shadow-card ${tone[type]}`}>
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label={t('COPY_DISMISS_NOTIFICATION')} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded px-2 py-1 hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" data-testid="manager_manager_sales_billing-sales-overview-local-toast-button-dismiss">
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
