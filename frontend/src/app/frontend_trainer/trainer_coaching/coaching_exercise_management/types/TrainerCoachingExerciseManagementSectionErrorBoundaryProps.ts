// RESPONSIBILITY: Owns the typed props contract for section error boundaries in Exercise Management.
import type { ReactNode } from 'react';

export interface TrainerExerciseSectionErrorBoundaryProps {
  sectionName: string;
  title: string;
  description: string;
  retryLabel: string;
  onRetry?: () => void;
  children: ReactNode;
}
