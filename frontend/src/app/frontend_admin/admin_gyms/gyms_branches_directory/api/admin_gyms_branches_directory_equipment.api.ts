// RESPONSIBILITY: Typed API client for gym equipment inventory CRUD inside admin_gyms/gyms_branches_directory (Rule 59).
// DATA FLOW: EquipmentPanel -> adminBranchesDirectoryApiFetch<T> + Zod validation -> /api/v1/admin/branches/equipment.

import { z } from 'zod';

import { ADMIN_GYMS_BRANCHES_DIRECTORY_API } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/config/admin_gyms_branches_directory.url_config';
import {
  adminBranchesDirectoryApiFetch,
  type AdminGymsBranchesDirectoryApiSuccess,
} from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectoryApiResponse';

export const equipmentBranchOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
});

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

export type EquipmentBranchOption = z.infer<typeof equipmentBranchOptionSchema>;
export type EquipmentItem = z.infer<typeof equipmentItemSchema>;

export interface CreateEquipmentPayload {
  branchId: string;
  name: string;
  assetCode?: string;
  category?: string;
  quantity?: number;
  status?: 'ACTIVE' | 'MAINTENANCE' | 'RETIRED';
}

export async function fetchEquipmentBranchOptions(): Promise<AdminGymsBranchesDirectoryApiSuccess<EquipmentBranchOption[]>> {
  return adminBranchesDirectoryApiFetch<EquipmentBranchOption[]>(ADMIN_GYMS_BRANCHES_DIRECTORY_API.base, {
    method: 'GET',
    dataSchema: z.array(equipmentBranchOptionSchema),
  });
}

export async function fetchEquipmentList(
  branchId?: string,
): Promise<AdminGymsBranchesDirectoryApiSuccess<EquipmentItem[]>> {
  const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return adminBranchesDirectoryApiFetch<EquipmentItem[]>(`${ADMIN_GYMS_BRANCHES_DIRECTORY_API.equipment}${qs}`, {
    method: 'GET',
    dataSchema: z.array(equipmentItemSchema),
  });
}

export async function createEquipmentItem(
  payload: CreateEquipmentPayload,
  idempotencyKey: string,
): Promise<AdminGymsBranchesDirectoryApiSuccess<EquipmentItem>> {
  return adminBranchesDirectoryApiFetch<EquipmentItem>(ADMIN_GYMS_BRANCHES_DIRECTORY_API.equipment, {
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
): Promise<AdminGymsBranchesDirectoryApiSuccess<EquipmentItem>> {
  return adminBranchesDirectoryApiFetch<EquipmentItem>(ADMIN_GYMS_BRANCHES_DIRECTORY_API.equipmentById(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
    dataSchema: equipmentItemSchema,
  });
}

export async function deleteEquipmentItem(
  id: string,
  idempotencyKey: string,
): Promise<AdminGymsBranchesDirectoryApiSuccess<{ id: string }>> {
  return adminBranchesDirectoryApiFetch<{ id: string }>(ADMIN_GYMS_BRANCHES_DIRECTORY_API.equipmentById(id), {
    method: 'DELETE',
    headers: { 'Idempotency-Key': idempotencyKey },
    dataSchema: z.object({ id: z.string() }),
  });
}
