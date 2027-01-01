// RESPONSIBILITY: Owns the typed props contract for section error boundaries in Individual Progress.
import type { ReactNode } from 'react';

export interface TrainerProgressSectionErrorBoundaryProps {
  sectionName: string;
  title: string;
  description: string;
  retryLabel: string;
  onRetry?: () => void;
  children: ReactNode;
}
