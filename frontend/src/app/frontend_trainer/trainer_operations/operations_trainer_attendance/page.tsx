import { Suspense } from 'react';
import Main from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceMain';

export default function TrainerPage() {
  return (
    <Suspense fallback={<div role="status" className="min-h-40 bg-skeleton-base motion-safe:animate-pulse" />}>
      <Main />
    </Suspense>
  );
}
