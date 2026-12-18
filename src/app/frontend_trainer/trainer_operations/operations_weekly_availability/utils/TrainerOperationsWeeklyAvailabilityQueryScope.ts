// RESPONSIBILITY: Resolves tenant and authenticated trainer identity scope for isolated TanStack Query keys.
import { getUser } from '@/lib/api';
import type { TrainerScheduleQueryTenantScope } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/utils/TrainerOperationsWeeklyAvailabilityScheduleQueryKeys';

export function resolveWeeklyAvailabilityQueryScope(): TrainerScheduleQueryTenantScope {
  const user = getUser();
  return {
    tenantId: user?.tenantId ? String(user.tenantId) : '',
    userId: user?.id ? String(user.id) : '',
  };
}
