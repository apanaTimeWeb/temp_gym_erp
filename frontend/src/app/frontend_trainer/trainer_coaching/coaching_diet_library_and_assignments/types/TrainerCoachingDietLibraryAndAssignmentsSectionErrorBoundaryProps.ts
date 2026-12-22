// RESPONSIBILITY: Owns the typed props contract for section error boundaries in Diet Library.
import type { ReactNode } from 'react';

export interface TrainerLibrarySectionErrorBoundaryProps {
  sectionName: string;
  title: string;
  description: string;
  retryLabel: string;
  onRetry?: () => void;
  children: ReactNode;
}
