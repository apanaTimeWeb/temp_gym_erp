"use client";
// RESPONSIBILITY: Module-local confirm/realtime contexts, isolated from sibling business modules.
import { useContext, type ReactNode } from 'react';
import {
  TrainerInfrastructureConfirmContext,
  TrainerInfrastructureConfirmProvider,
} from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/components/TrainerOperationsMemberAttendanceTrainerInfrastructureConfirmProvider';

export default function TrainerOperationsMemberAttendanceLocalProviders({ children }: { children: ReactNode }) {
  const existingConfirm = useContext(TrainerInfrastructureConfirmContext);
  if (existingConfirm) {
    return <>{children}</>;
  }
  return <TrainerInfrastructureConfirmProvider>{children}</TrainerInfrastructureConfirmProvider>;
}
