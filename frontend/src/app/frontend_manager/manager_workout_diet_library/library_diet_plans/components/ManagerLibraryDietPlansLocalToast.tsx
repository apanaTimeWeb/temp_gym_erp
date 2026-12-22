// RESPONSIBILITY: Renders a diet-library-local status or alert message with severity styling and a caller-owned dismiss action; it does not persist notifications or modify diet plans.
import { X } from 'lucide-react';
import type { ManagerToastType } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/types/ManagerLibraryDietPlansLocalToastTypes';

type ManagerLocalToastProps = { message: string; type: ManagerToastType; onClose: () => void; dismissLabel: string; 'data-testid'?: string };
const tone: Record<ManagerToastType, string> = { success: 'border-success bg-success-bg text-text-primary', error: 'border-danger bg-danger-bg text-text-primary', warning: 'border-warning bg-warning-bg text-text-primary', info: 'border-info bg-info-bg text-text-primary' };
export default function ManagerLibraryDietPlansLocalToast({ message, type, onClose, dismissLabel, 'data-testid': testId }: ManagerLocalToastProps) {
  if (!message.trim()) return null;
  return (
    <div data-testid={testId} role={type === 'error' ? 'alert' : 'status'} aria-live={type === 'error' ? 'assertive' : 'polite'} className={`flex items-start justify-between gap-3 rounded-md border p-3 text-sm shadow-card ${tone[type]}`}>
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label={dismissLabel} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded px-2 py-1 hover:opacity-70 cursor-pointer motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="manager_manager_workout_diet_library-library-diet-plans-local-toast-button-dismiss">
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
