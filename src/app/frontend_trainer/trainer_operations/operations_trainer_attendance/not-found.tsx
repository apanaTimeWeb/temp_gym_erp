import Link from 'next/link';
import { TRAINER_OPERATIONS_TRAINER_ATTENDANCE_ROUTES } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/config/trainer_operations_trainer_attendance.url_config';

export default function NotFound() {
  return (
    <div role="status" className="min-h-64 flex flex-col items-center justify-center p-6 text-center space-y-3">
      <p className="text-base font-semibold text-text-primary">Screen not found.</p>
      <Link
        href={TRAINER_OPERATIONS_TRAINER_ATTENDANCE_ROUTES.DASHBOARD}
        className="min-h-11 inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        Return to Dashboard
      </Link>
    </div>
  );
}
