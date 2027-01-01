"use client";
// RESPONSIBILITY: Module-local confirm/realtime contexts, isolated from sibling business modules.
import { useContext, type ReactNode } from 'react';
import {
  TrainerInfrastructureConfirmContext,
  TrainerInfrastructureConfirmProvider,
} from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsTrainerInfrastructureConfirmProvider';

export default function TrainerOperationsLeaveRequestsLocalProviders({ children }: { children: ReactNode }) {
  const existingConfirm = useContext(TrainerInfrastructureConfirmContext);
  return existingConfirm ? <>{children}</> : <TrainerInfrastructureConfirmProvider>{children}</TrainerInfrastructureConfirmProvider>;
}
