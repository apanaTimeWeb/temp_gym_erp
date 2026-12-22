"use client";
// RESPONSIBILITY: Module-local confirm/realtime contexts, isolated from sibling business modules.
import { useContext, type ReactNode } from 'react';
import {
  TrainerInfrastructureConfirmContext,
  TrainerInfrastructureConfirmProvider,
} from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/components/TrainerOperationsWeeklyAvailabilityTrainerInfrastructureConfirmProvider';

export default function TrainerOperationsWeeklyAvailabilityLocalProviders({ children }: { children: ReactNode }) {
  const existingConfirm = useContext(TrainerInfrastructureConfirmContext);
  if (existingConfirm) {
    return <>{children}</>;
  }
  return <TrainerInfrastructureConfirmProvider>{children}</TrainerInfrastructureConfirmProvider>;
}
