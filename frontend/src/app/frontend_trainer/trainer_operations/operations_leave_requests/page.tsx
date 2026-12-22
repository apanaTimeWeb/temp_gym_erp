import { Suspense } from 'react';
import Main from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/components/TrainerOperationsLeaveRequestsMain';
export default function OperationsLeaveRequestsPage() { return <Suspense fallback={<div role="status" className="min-h-40 motion-safe:animate-pulse bg-skeleton-base" />}><Main /></Suspense>; }
