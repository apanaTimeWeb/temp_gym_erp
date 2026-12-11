// RESPONSIBILITY: Coordinates the payroll-and-ledger page’s local view selection and mounts the corresponding payroll, ledger, advance, and due surfaces; it does not own payroll calculations or payment transport.
"use client";
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import ManagerPayrollAndLedgerPayrollTable from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerPayrollTable';
import ManagerPayrollAndLedgerLedgerTable from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerLedgerTable';
import ManagerPayrollAndLedgerAdvanceTable from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerAdvanceTable';
import ManagerPayrollAndLedgerDueTable from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerDueTable';
import ManagerPayrollAndLedgerPayrollModal from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerPayrollModal';
import ManagerPayrollAndLedgerPaymentModal from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerPaymentModal';
import { ManagerPayrollAndLedgerUIProvider } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/hooks/useManagerStaffPayrollAndAttendanceUIState';
const VIEWS = ['payroll', 'ledger', 'advance', 'due'] as const;
export default function PayrollAndLedgerMain() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const [view, setView] = useState<typeof VIEWS[number]>('payroll');
  return (
    <ManagerPayrollAndLedgerUIProvider>
      <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/35 bg-card dark:bg-gradient-to-br dark:from-[#281E10] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#FACC15] via-[#6366F1] to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('TEXT_PAYROLL_AND_LEDGER_HEADING')}</h1>
      </div>
      <nav aria-label={t('TEXT_PAYROLL_LEDGER_VIEWS_LABEL')} className="flex w-full sm:w-fit overflow-x-auto gap-1.5 bg-card dark:bg-[#0E1526] border border-border dark:border-white/15 p-1.5 rounded-2xl shadow-card">{VIEWS.map((item) => <button key={item} type="button" aria-pressed={view === item} onClick={() => setView(item)} className={`min-h-10 whitespace-nowrap px-4 py-2 text-sm font-semibold rounded-xl motion-safe:transition-all cursor-pointer ${view === item ? 'bg-primary text-on-primary shadow-sm shadow-orange-500/25' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'}`} data-testid={`manager_staff_hr-payroll-and-ledger-main-tab-${item}`}>{item === 'payroll' ? t('TEXT_PAYROLL_TAB') : item === 'ledger' ? t('COPY_STAFF_LEDGER') : item === 'advance' ? t('COPY_GIVE_ADVANCE') : t('COPY_PAY_DUE')}</button>)}</nav>
      {view === 'payroll' && <ManagerPayrollAndLedgerPayrollTable />}
      {view === 'ledger' && <ManagerPayrollAndLedgerLedgerTable />}
      {view === 'advance' && <ManagerPayrollAndLedgerAdvanceTable />}
      {view === 'due' && <ManagerPayrollAndLedgerDueTable />}
      <ManagerPayrollAndLedgerPayrollModal />
      <ManagerPayrollAndLedgerPaymentModal />
      </section>
    </ManagerPayrollAndLedgerUIProvider>
  );
}
