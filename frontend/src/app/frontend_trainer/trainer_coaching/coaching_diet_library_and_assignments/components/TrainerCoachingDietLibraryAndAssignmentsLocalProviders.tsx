"use client";
// RESPONSIBILITY: Module-local confirm/realtime contexts, isolated from sibling business modules and idempotent when nested.
import { useContext, type ReactNode } from 'react';
import {
  TrainerInfrastructureConfirmContext,
  TrainerInfrastructureConfirmProvider,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructureConfirmProvider';

export default function TrainerCoachingDietLibraryAndAssignmentsLocalProviders({ children }: { children: ReactNode }) {
  const existingConfirm = useContext(TrainerInfrastructureConfirmContext);
  if (existingConfirm) return <>{children}</>;
  return <TrainerInfrastructureConfirmProvider>{children}</TrainerInfrastructureConfirmProvider>;
}
