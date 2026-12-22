// DATA FLOW: Payroll payment selection → useManagerStaffPayrollAndAttendancePaymentModalState → HR payment modal fields.
'use client';

import { useCallback, useState } from 'react';

import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureFromManagerMinorUnits';

/**
 * @description Owns the editable payment amount and submitting flag for the HR salary-payment modal without cascading effects.
 * @dependencies ManagerInfrastructureFromManagerMinorUnits conversion plus React state.
 * @edge-case Derives the initial modal amount directly from the active payroll record until edited for that payrollId.
 */
export function useManagerStaffPayrollAndAttendancePaymentModalState(paymentModal: { payrollId: string; staffName: string; pendingAmount: number } | null) {
  const [draftOverride, setDraftOverride] = useState<{ payrollId: string; value: number | '' } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const amount: number | '' = !paymentModal
    ? ''
    : draftOverride?.payrollId === paymentModal.payrollId
    ? draftOverride.value
    : ManagerInfrastructureFromManagerMinorUnits(paymentModal.pendingAmount);

  const setAmount = useCallback(
    (value: number | '') => {
      if (!paymentModal) return;
      setDraftOverride({ payrollId: paymentModal.payrollId, value });
    },
    [paymentModal],
  );

  return { amount, setAmount, isSubmitting, setIsSubmitting };
}
