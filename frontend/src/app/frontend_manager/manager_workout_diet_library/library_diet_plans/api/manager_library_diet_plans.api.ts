import { MANAGER_LIBRARY_DIET_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/config/manager_library_diet_plans.url_config';
import { z } from 'zod';

import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/api';



import { dietPlanSchema } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/schemas/manager_library_diet_plans.schemas';
import type { DietPlan } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/types/manager_library_diet_plans.types';


export type ManagerLibraryDietPlansListParams = Record<string, string>;

/**
 * @description Provides the ManagerLibraryDietPlansApi implementation for the library module (diet plans only; exercises live in canonical exercise_library).
 * @dependencies Module-local contracts and approved host infrastructure only (no cross-submodule imports).
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
function buildCleanQuery(params?: ManagerLibraryDietPlansListParams): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params ?? {})) {
    const trimmed = typeof v === 'string' ? v.trim() : '';
    if (trimmed.length > 0 && !((k === 'goal' || k === 'level') && trimmed.toUpperCase() === 'ALL')) {
      qs.set(k, trimmed);
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const ManagerLibraryDietPlansApi = {
  fetchDietPlans: async (params?: ManagerLibraryDietPlansListParams): Promise<ApiResponse<{ dietPlans: DietPlan[]; total: number }>> => {
    return apiFetch(`${MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLANS_BASE}${buildCleanQuery(params)}`, {
      dataSchema: z.object({ dietPlans: z.array(dietPlanSchema), total: z.number() }),
    });
  },
  createDietPlan: async (body: Partial<DietPlan>, idempotencyKey: string): Promise<ApiResponse<DietPlan>> => apiFetch(
    MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLANS_BASE,
    { method: 'POST', body: JSON.stringify(body), headers: { 'Idempotency-Key': idempotencyKey }, dataSchema: dietPlanSchema },
  ),
  updateDietPlan: async (id: string, body: Partial<DietPlan>, idempotencyKey: string): Promise<ApiResponse<DietPlan>> => apiFetch(
    MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLAN_UPDATE(id),
    { method: 'PATCH', body: JSON.stringify(body), headers: { 'Idempotency-Key': idempotencyKey }, dataSchema: dietPlanSchema },
  ),
  deleteDietPlan: async (id: string, idempotencyKey: string): Promise<ApiResponse<{ id: string }>> => apiFetch(
    MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLAN_DELETE(id),
    { method: 'DELETE', headers: { 'Idempotency-Key': idempotencyKey }, dataSchema: z.object({ id: z.string() }) },
  ),
};
