// RESPONSIBILITY: Resolves tenant and authenticated trainer identity scope for isolated TanStack Query keys.
import { getUser } from '@/lib/api';
import type { TrainerAttendanceQueryTenantScope } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/utils/TrainerOperationsTrainerAttendanceAttendanceQueryKeys';

export function resolveTrainerAttendanceQueryScope(): TrainerAttendanceQueryTenantScope {
  const user = getUser();
  return {
    tenantId: user?.tenantId ? String(user.tenantId) : '',
    userId: user?.id ? String(user.id) : '',
  };
}
