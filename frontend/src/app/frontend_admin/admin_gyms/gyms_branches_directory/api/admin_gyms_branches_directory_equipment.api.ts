// RESPONSIBILITY: Typed API client for gym equipment inventory CRUD inside admin_gyms/gyms_branches_directory (Rule 59).
// DATA FLOW: EquipmentPanel -> apiFetch<T> + Zod validation -> /api/v1/admin/branches/equipment.

import { z } from 'zod';

import { apiFetch, type ApiResponse } from '@/lib/api';

export const equipmentItemSchema = z.object({
  id: z.string(),
  branchId: z.string(),
  branchName: z.string().nullable(),
  name: z.string(),
  assetCode: z.string().nullable(),
  category: z.string(),
  quantity: z.number(),
  status: z.string(),
  createdAt: z.string(),
});

export type EquipmentItem = z.infer<typeof equipmentItemSchema>;

export interface CreateEquipmentPayload {
  branchId: string;
  name: string;
  assetCode?: string;
  category?: string;
  quantity?: number;
  status?: 'ACTIVE' | 'MAINTENANCE' | 'RETIRED';
}

export async function fetchEquipmentList(branchId?: string): Promise<ApiResponse<EquipmentItem[]>> {
  const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<EquipmentItem[]>(`/api/v1/admin/branches/equipment${qs}`, {
    dataSchema: z.array(equipmentItemSchema),
  });
}

export async function createEquipmentItem(
  payload: CreateEquipmentPayload,
  idempotencyKey: string,
): Promise<ApiResponse<EquipmentItem>> {
  return apiFetch<EquipmentItem>('/api/v1/admin/branches/equipment', {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
    dataSchema: equipmentItemSchema,
  });
}

export async function updateEquipmentItem(
  id: string,
  payload: Partial<Omit<CreateEquipmentPayload, 'branchId'>>,
  idempotencyKey: string,
): Promise<ApiResponse<EquipmentItem>> {
  return apiFetch<EquipmentItem>(`/api/v1/admin/branches/equipment/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
    dataSchema: equipmentItemSchema,
  });
}

export async function deleteEquipmentItem(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ id: string }>> {
  return apiFetch<{ id: string }>(`/api/v1/admin/branches/equipment/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'Idempotency-Key': idempotencyKey },
    dataSchema: z.object({ id: z.string() }),
  });
}
