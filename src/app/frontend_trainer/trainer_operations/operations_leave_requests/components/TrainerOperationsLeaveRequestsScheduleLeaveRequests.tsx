"use client";
// RESPONSIBILITY: Renders the Schedule leave-request screen composing KPIs and the leave table; mutation ownership remains in Schedule query state.
// DATA FLOW: TanStack Query schedule response → leave rows/cards → feature-owned modal or local expansion.
import { useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import TrainerScheduleLoadingSkeleton from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsScheduleLoadingSkeleton';
import { useTrainerScheduleQuery } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/hooks/useTrainerOperationsLeaveRequestsScheduleQuery';
import { useTrainerScheduleMutations } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/hooks/useTrainerOperationsLeaveRequestsScheduleMutations';
import { useTrainerScheduleStore } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/state/useTrainerOperationsLeaveRequestsScheduleStore';
import { useTrainerInfrastructureConfirm } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/hooks/TrainerOperationsLeaveRequestsuseTrainerInfrastructureConfirm';
import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/hooks/TrainerOperationsLeaveRequestsuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/hooks/TrainerOperationsLeaveRequestsuseTrainerInfrastructureIdempotencyKey';
import { TrainerOperationsLeaveRequestsLeaveKpis } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsLeaveKpis';
import { TrainerOperationsLeaveRequestsLeaveTable } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsLeaveTable';
import TrainerOperationsLeaveRequestsSectionErrorBoundary from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsSectionErrorBoundary';

export default function TrainerScheduleLeaveRequests() {
  const t = useTranslations('TRAINER_SCHEDULE');
  const { data, isPending, isError, isFetching, refetch } = useTrainerScheduleQuery();
  const { withdrawLeave, withdrawLeavePending } = useTrainerScheduleMutations();
  const { confirm } = useTrainerInfrastructureConfirm();
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const actionKeys = useTrainerInfrastructureIdempotencyKey();
  const openLeaveModal = useTrainerScheduleStore((state) => state.openLeaveModal);

  const handleWithdrawLeave = async (leaveId: string) => {
    const approved = await confirm({
      title: t('TEXT_LR_WITHDRAW_TITLE'),
      message: t('TEXT_LR_WITHDRAW_MESSAGE', { id: leaveId }),
      type: 'danger',
      confirmText: t('TEXT_LR_WITHDRAW'),
    });
    if (!approved) return;
    const actionId = `withdraw-leave-${leaveId}`;
    const key = actionKeys.begin(actionId);
    try {
      const response = await withdrawLeave({ id: leaveId, idempotencyKey: key });
      actionKeys.clear(actionId);
      showSuccess(response.message, actionId);
    } catch (err) {
      showError(err, actionId);
    }
  };

  const leaveRequests = useMemo(() => data?.leaves ?? [], [data?.leaves]);
  const totalRequests = leaveRequests.length;
  const approvedLeaves = useMemo(
    () => leaveRequests.filter((l) => l.status.toUpperCase() === 'APPROVED').length,
    [leaveRequests],
  );
  const pendingLeaves = useMemo(
    () => leaveRequests.filter((l) => l.status.toUpperCase() === 'PENDING').length,
    [leaveRequests],
  );
  const leaveBalance = Math.max(0, 15 - approvedLeaves);

  if (isPending) return <TrainerScheduleLoadingSkeleton />;

  if (isError || !data) {
    return (
      <div className="p-6" role="alert" data-testid="trainer_schedule-schedule-leave_requests_unable_to_load_leave_requests">
        <div className="rounded-xl border border-border bg-danger-bg p-5" data-testid="trainer_schedule-trainer_schedule-leave-requests-danger-state-30-1">
          <p className="text-sm font-semibold text-danger-text" data-testid="trainer_schedule-leave-requests_error_state">
            {t('TEXT_UNABLE_TO_LOAD_LEAVE_REQUESTS')}
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="mt-3 min-h-11 min-w-28 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-danger text-on-danger motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_schedule-trainerscheduleleaverequests-button_1"
          >
            {isFetching ? (
              <>
                <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" strokeWidth={2} />
                {t('TEXT_RETRYING')}
              </>
            ) : (
              t('TEXT_RETRY')
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <TrainerOperationsLeaveRequestsSectionErrorBoundary sectionName={t('TEXT_LEAVE_REQUESTS')}>
        <TrainerOperationsLeaveRequestsLeaveKpis
          totalRequests={totalRequests}
          approvedLeaves={approvedLeaves}
          pendingLeaves={pendingLeaves}
          leaveBalance={leaveBalance}
        />
      </TrainerOperationsLeaveRequestsSectionErrorBoundary>
      <TrainerOperationsLeaveRequestsSectionErrorBoundary sectionName={t('TEXT_TIME_OFF_REQUESTS')}>
        <TrainerOperationsLeaveRequestsLeaveTable
          leaveRequests={leaveRequests}
          openLeaveModal={openLeaveModal}
          onWithdrawLeave={handleWithdrawLeave}
          withdrawing={withdrawLeavePending}
          onRefresh={() => void refetch()}
          isRefreshing={isFetching}
        />
      </TrainerOperationsLeaveRequestsSectionErrorBoundary>
    </div>
  );
}
