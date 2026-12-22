// RESPONSIBILITY: Coordinates the payroll-and-ledger page’s local view selection and mounts the corresponding payroll, ledger, advance, and due surfaces; it does not own payroll calculations or payment transport.
"use client";
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import ManagerToast from '@/components/ui/manager_toast/ManagerToast';
import ManagerPayrollAndLedgerPayrollTable from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerPayrollTable';
import ManagerPayrollAndLedgerLedgerTable from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerLedgerTable';
import ManagerPayrollAndLedgerAdvanceTable from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerAdvanceTable';
import ManagerPayrollAndLedgerDueTable from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerDueTable';
import ManagerPayrollAndLedgerPayrollModal from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerPayrollModal';
import ManagerPayrollAndLedgerPaymentModal from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerPaymentModal';
import { ManagerPayrollAndLedgerSectionBoundary } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerSectionBoundary';
import { ManagerPayrollAndLedgerUIProvider, useManagerStaffPayrollAndAttendanceUIState } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/hooks/useManagerStaffPayrollAndAttendanceUIState';

const VIEWS = ['payroll', 'ledger', 'advance', 'due'] as const;

function PayrollAndLedgerToastHost() {
  const { toast, hideToast } = useManagerStaffPayrollAndAttendanceUIState();
  if (!toast) return null;
  return <ManagerToast message={toast.message} type={toast.type} onClose={hideToast} data-testid="manager_hr-payroll-toast" />;
}

export default function PayrollAndLedgerMain() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const [view, setView] = useState<typeof VIEWS[number]>('payroll');
  return (
    <ManagerPayrollAndLedgerUIProvider>
      <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('TEXT_PAYROLL_AND_LEDGER_HEADING')}</h1>
      </div>
      <nav aria-label={t('TEXT_PAYROLL_LEDGER_VIEWS_LABEL')} className="flex w-full sm:w-fit overflow-x-auto gap-1.5 bg-card border border-border p-1.5 rounded-2xl shadow-card">{VIEWS.map((item) => <button key={item} type="button" aria-pressed={view === item} onClick={() => setView(item)} className={`min-h-11 whitespace-nowrap px-4 py-2 text-sm font-semibold rounded-xl motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${view === item ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'}`} data-testid={`manager_staff_hr-payroll-and-ledger-main-tab-${item}`}>{item === 'payroll' ? t('TEXT_PAYROLL_TAB') : item === 'ledger' ? t('COPY_STAFF_LEDGER') : item === 'advance' ? t('COPY_GIVE_ADVANCE') : t('COPY_PAY_DUE')}</button>)}</nav>
      <ManagerPayrollAndLedgerSectionBoundary
        title={t('PAYROLL_LEDGER_BOUNDARY_TITLE')}
        message={t('PAYROLL_LEDGER_BOUNDARY_MESSAGE')}
        retryLabel={t('PAYROLL_LEDGER_BOUNDARY_RETRY')}
        resetKey={view}
      >
        {view === 'payroll' && <ManagerPayrollAndLedgerPayrollTable />}
        {view === 'ledger' && <ManagerPayrollAndLedgerLedgerTable />}
        {view === 'advance' && <ManagerPayrollAndLedgerAdvanceTable />}
        {view === 'due' && <ManagerPayrollAndLedgerDueTable />}
      </ManagerPayrollAndLedgerSectionBoundary>
      <ManagerPayrollAndLedgerPayrollModal />
      <ManagerPayrollAndLedgerPaymentModal />
      <PayrollAndLedgerToastHost />
      </section>
    </ManagerPayrollAndLedgerUIProvider>
  );
}
