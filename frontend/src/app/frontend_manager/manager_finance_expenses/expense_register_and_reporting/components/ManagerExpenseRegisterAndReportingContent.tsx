// RESPONSIBILITY: Renders ManagerExpenseRegisterAndReportingContent's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, type KeyboardEvent } from 'react';

import { useTranslations } from 'next-intl';

import ManagerExpenseRegisterAndReportingModal from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/components/ManagerExpenseRegisterAndReportingModal';
import ManagerExpenseRegisterAndReportingViews from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/components/ManagerExpenseRegisterAndReportingViews';
import { resolveManagerExpenseRegisterAndReportingView } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/ManagerExpenseRegisterAndReportingResolveView';
import type { ManagerExpenseRegisterAndReportingViewId } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/types/manager_expense_register_and_reporting.types';
import { useManagerExpenseRegisterAndReportingLogic } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingLogic';

const VALID_VIEWS: ReadonlyArray<ManagerExpenseRegisterAndReportingViewId> = [
  'add-expense',
  'view-expenses',
  'expense-report',
];

/** @description Renders the ManagerExpenseRegisterAndReportingContent component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module. @edge-case Preserves modal lifecycle and keyboard-accessible URL-backed view tabs. */
export function ManagerExpenseRegisterAndReportingContent() {
  const t = useTranslations('MANAGER_EXPENSE_REGISTER_AND_REPORTING');

  const { setShowModal } = useManagerExpenseRegisterAndReportingLogic();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedView = searchParams.get('view') ?? searchParams.get('tab');
  const activeTab: ManagerExpenseRegisterAndReportingViewId = resolveManagerExpenseRegisterAndReportingView(requestedView);

  const setActiveTab = useCallback(
    (view: string) => {
      if (!VALID_VIEWS.includes(view as ManagerExpenseRegisterAndReportingViewId)) return;
      const params = new URLSearchParams(searchParams.toString());
      params.set('view', view);
      params.delete('tab');
      params.delete('page');
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const expenseViews = [
    { id: 'add-expense' as const, label: t('COPY_ADD_EXPENSE') },
    { id: 'view-expenses' as const, label: t('COPY_VIEW_EXPENSES') },
    { id: 'expense-report' as const, label: t('COPY_EXPENSE_REPORT') },
  ];

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentId: ManagerExpenseRegisterAndReportingViewId) => {
    const idx = expenseViews.findIndex((item) => item.id === currentId);
    const total = expenseViews.length;
    const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    const nextArrow = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevArrow = isRtl ? 'ArrowRight' : 'ArrowLeft';
    const nextIdx =
      event.key === nextArrow
        ? (idx + 1) % total
        : event.key === prevArrow
          ? (idx - 1 + total) % total
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? total - 1
              : idx;
    if (nextIdx !== idx) {
      event.preventDefault();
      const next = expenseViews[nextIdx];
      setActiveTab(next.id);
      document.getElementById(`manager-expense-tab-${next.id}`)?.focus();
    }
  };

  return (
    <div className="min-h-full pb-10">
      <div className="w-full p-4 sm:p-6 space-y-5">
        <div
          role="tablist"
          aria-label={t('COPY_EXPENSES_1')}
          className="flex w-full sm:w-fit overflow-x-auto gap-1.5 bg-card border border-border p-1.5 rounded-2xl shadow-card"
        >
          {expenseViews.map(({ id, label }, mapIndex) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`manager-expense-tab-${id}`}
              aria-selected={activeTab === id}
              tabIndex={activeTab === id ? 0 : -1}
              data-testid={`manager_expenses-expenses-managerexpensescontent-button-add-expense-${mapIndex}`}
              onClick={() => setActiveTab(id)}
              onKeyDown={(event) => handleTabKeyDown(event, id)}
              className={`shrink-0 min-h-11 min-w-11 whitespace-nowrap px-4 py-2 text-sm font-semibold rounded-xl motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer ${
                activeTab === id
                  ? 'bg-primary text-on-primary shadow-card'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <ManagerExpenseRegisterAndReportingViews activeView={activeTab} onOpenExpense={() => setShowModal(true)} />

        <ManagerExpenseRegisterAndReportingModal />
      </div>
    </div>
  );
}
