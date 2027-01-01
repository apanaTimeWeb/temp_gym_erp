"use client";
// RESPONSIBILITY: Module-local confirm/realtime contexts, isolated from sibling business modules.
import { useContext, type ReactNode } from 'react';
import { TrainerInfrastructureConfirmContext, TrainerInfrastructureConfirmProvider } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/components/TrainerCoachingProgressComparisonTrainerInfrastructureConfirmProvider';

export default function TrainerCoachingProgressComparisonLocalProviders({children}: {children: ReactNode}) {
  const existingConfirm = useContext(TrainerInfrastructureConfirmContext);
  if (existingConfirm) return <>{children}</>;
  return <TrainerInfrastructureConfirmProvider>{children}</TrainerInfrastructureConfirmProvider>;
}
