// RESPONSIBILITY: Prop and state contracts for the module-local section error boundary.
import type { ReactNode } from 'react';

export interface TrainerCoachingSessionsSectionErrorBoundaryProps {
  sectionName: string;
  title: string;
  description: string;
  retryLabel: string;
  children: ReactNode;
}

export interface TrainerCoachingSessionsSectionErrorBoundaryState {
  hasError: boolean;
}
