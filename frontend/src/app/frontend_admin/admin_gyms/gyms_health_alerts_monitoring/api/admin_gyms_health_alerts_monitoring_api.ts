// RESPONSIBILITY: Owns the documented Admin Gym Health Alerts HTTP contract.
// DATA FLOW: feature hook/view → feature API client → apiFetch host transport → typed ApiResponse/data validation → UI/cache (admin_gym_health_alerts/gym_health_alerts_monitoring/api/admin_gyms_health_alerts_monitoring_api.ts)

import { z } from 'zod';
import { adminGymHealthAlertsMonitoringApiFetch as apiFetch } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/utils/AdminGymsHealthAlertsMonitoringApiResponse';
import { ADMIN_GYMS_HEALTH_ALERTS_MONITORING_API } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/config/admin_gyms_health_alerts_monitoring.url_config';
import type { AdminGymHealthAlertsQueryParams, GymHealthAlert, GymHealthKPIData } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/types/AdminGymsHealthAlertsMonitoringTypes';
import { gymHealthAlertSchema, gymHealthKpiDataSchema } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/schemas/AdminGymsHealthAlertsMonitoringSchemas';

const DEFAULT_ALERTS_FETCH_LIMIT = 100;

function buildQuery(params?: AdminGymHealthAlertsQueryParams): string {
  const query = new URLSearchParams();
  if (params?.severity) query.set('severity', params.severity);
  if (params?.search) query.set('search', params.search);
  if (params?.branchId) query.set('branchId', params.branchId);
  query.set('limit', String(params?.limit ?? DEFAULT_ALERTS_FETCH_LIMIT));
  const value = query.toString();
  return value ? `?${value}` : '';
}

export const AdminGymHealthAlertsApi = {
  fetchAlerts: async (params?: AdminGymHealthAlertsQueryParams) => apiFetch<GymHealthAlert[]>(`${ADMIN_GYMS_HEALTH_ALERTS_MONITORING_API.alerts}${buildQuery(params)}`, { method: 'GET', dataSchema: z.array(gymHealthAlertSchema) }),
  fetchSummary: async (branchId?: string) => {
    const suffix = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    return apiFetch<GymHealthKPIData>(`${ADMIN_GYMS_HEALTH_ALERTS_MONITORING_API.summary}${suffix}`, { method: 'GET', dataSchema: gymHealthKpiDataSchema });
  },
  dismissAlert: async (id: string, idempotencyKey: string) => apiFetch<null>(ADMIN_GYMS_HEALTH_ALERTS_MONITORING_API.dismiss(id), { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, dataSchema: z.null() }),
};
