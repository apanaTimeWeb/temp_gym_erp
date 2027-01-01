import { MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API } from '@/app/frontend_manager/manager_staff_hr/staff_directory/config/manager_staff_hr_staff_directory.url_config';
import { z } from 'zod';

import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/api';


import { staffSchema } from '@/app/frontend_manager/manager_staff_hr/staff_directory/schemas/manager_staff_hr_staff_directory.schemas';
import type { Staff } from '@/app/frontend_manager/manager_staff_hr/staff_directory/types/manager_staff_hr_staff_directory.types';

/**
 * @description Provides the ManagerStaffPayrollAndAttendanceApi implementation for the hr module.
 * @dependencies Module-local contracts and approved host infrastructure only (no cross-submodule imports).
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
function serializeOptionalDate(value: string | Date | undefined): string | undefined {
  if (value === undefined) return undefined;
  return value instanceof Date ? value.toISOString() : value;
}

function buildCleanQuery(params?: Record<string, string>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params ?? {})) {
    const trimmed = typeof v === 'string' ? v.trim() : '';
    if (trimmed.length > 0 && !(k === 'role' && trimmed.toUpperCase() === 'ALL')) {
      qs.set(k, trimmed);
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const ManagerStaffPayrollAndAttendanceApi = {
  fetchStaff: async (params?: Record<string, string>): Promise<ApiResponse<{ staff: Staff[]; total: number }>> => {
    return apiFetch(`${MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_BASE}${buildCleanQuery(params)}`, { dataSchema: z.object({ staff: z.array(staffSchema), total: z.number() }) });
  },

  fetchStaffById: async (id: string): Promise<ApiResponse<Staff>> => {
    return apiFetch(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_GET_ONE(id), { dataSchema: staffSchema });
  },

  createStaff: async (body: Omit<Partial<Staff>, 'joinDate'> & { joinDate?: string | Date }, idempotencyKey: string): Promise<ApiResponse<Staff>> => {
    const serializedBody = { ...body, ...(body.joinDate ? { joinDate: serializeOptionalDate(body.joinDate) } : {}) };
    return apiFetch(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_BASE, { method: 'POST', body: JSON.stringify(serializedBody), headers: { 'Idempotency-Key': idempotencyKey }, dataSchema: staffSchema });
  },

  updateStaff: async (id: string, body: Omit<Partial<Staff>, 'joinDate'> & { joinDate?: string | Date }, idempotencyKey: string): Promise<ApiResponse<Staff>> => {
    const serializedBody = { ...body, ...(body.joinDate ? { joinDate: serializeOptionalDate(body.joinDate) } : {}) };
    return apiFetch(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_GET_ONE(id), { method: 'PATCH', body: JSON.stringify(serializedBody), headers: { 'Idempotency-Key': idempotencyKey }, dataSchema: staffSchema });
  },

  deleteStaff: async (id: string, idempotencyKey: string): Promise<ApiResponse<{ id: string }>> => {
    return apiFetch(MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_API.STAFF_GET_ONE(id), { method: 'DELETE', headers: { 'Idempotency-Key': idempotencyKey }, dataSchema: z.object({ id: z.string() }) });
  }
};
