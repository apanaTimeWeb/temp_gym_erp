import { apiFetch } from '@/lib/api';

import { TrainerDashboardStatsSchema } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/schemas/TrainerDashboardOverviewDomainSchemas';

import { TRAINER_DASHBOARD_OVERVIEW_API } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/config/trainer_dashboard_overview.url_config';

import { TrainerInfrastructureApiResponseSchema } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/schemas/TrainerDashboardOverviewTrainerInfrastructureApiResponseSchema';

import type { TrainerDashboardStats } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/types/TrainerDashboardOverviewTypes';

export const TrainerDashboardApi = {
  fetchDashboardStats: async (range?: string, startDate?: string, endDate?: string): Promise<TrainerDashboardStats> => {
    const params = new URLSearchParams();
    if (range) params.append('range', range);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    const q = params.toString() ? `?${params.toString()}` : '';
    const raw = await apiFetch<unknown>(`${TRAINER_DASHBOARD_OVERVIEW_API.STATS}${q}`);
    const response = TrainerInfrastructureApiResponseSchema(TrainerDashboardStatsSchema).parse(raw);
    if (!response.success || !response.data) throw new Error(response.message);
    return response.data;
  },
};

