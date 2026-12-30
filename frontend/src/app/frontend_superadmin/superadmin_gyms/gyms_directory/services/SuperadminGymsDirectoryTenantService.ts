// RESPONSIBILITY: Live data service for the Gyms directory. Every call goes through gymsApi/apiFetch.
// DATA FLOW: tenantService → gymsApi → apiFetch → backend. No mock database is reachable here.

import { gymsApi } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/api/superadmin_gyms_directory.api';
import { createSuperadminGymsDirectoryFormApiError } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryFormApiErrors';

import type { ApiResponse, ApiSuccess } from '@/lib/api';
import {
  toDirectoryPlan,
  toDirectoryTenant,
} from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/utils/SuperadminGymsDirectoryTenantAdapter';

import type { Tenant as ContractTenant } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/types/superadmin_gyms_directory.types';

import type {
  CreateTenantInput,
  ListParams,
  ListResponse,
  Plan,
  ProvisioningStepProgress,
  Tenant,
  TenantEvent,
  UpdateTenantInput,
} from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/types/SuperadminGymsDirectoryTenantTypes';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

/** Builds the query string the backend list endpoint expects from directory list params. */
function toListQuery(params?: ListParams): Record<string, string> {
  const query: Record<string, string> = {
    page: String(params?.page ?? DEFAULT_PAGE),
    limit: String(params?.limit ?? DEFAULT_LIMIT),
    sortBy: params?.sortBy ?? 'createdAt',
    sortOrder: params?.sortOrder ?? 'desc',
  };
  if (params?.search) query.search = params.search;
  if (params?.status && params.status !== 'All') query.status = params.status;
  if (params?.planId && params.planId !== 'All') query.plan = params.planId;
  return query;
}

function assertSuccess<T>(response: ApiResponse<T>): asserts response is ApiSuccess<T> {
  if (!response.success) {
    throw createSuperadminGymsDirectoryFormApiError(response, 'The request failed. Please retry.');
  }
}

function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

function toProvisionBody(payload: CreateTenantInput): Record<string, unknown> {
  return { ...payload };
}

function toUpdateBody(payload: UpdateTenantInput): Partial<ContractTenant> {
  const body: Partial<ContractTenant> = {};
  if (payload.gymName !== undefined) body.name = payload.gymName;
  if (payload.ownerName !== undefined) body.ownerName = payload.ownerName;
  if (payload.adminEmail !== undefined) body.adminEmail = payload.adminEmail;
  if (payload.phone !== undefined) body.phone = payload.phone;
  if (payload.planId !== undefined) body.plan = payload.planId;
  if (payload.city !== undefined) body.city = payload.city;
  if (payload.state !== undefined) body.state = payload.state;
  if (payload.address !== undefined) body.address = payload.address;
  if (payload.postalCode !== undefined) body.postalCode = payload.postalCode;
  if (payload.gstNumber !== undefined) body.gstNumber = payload.gstNumber;
  return body;
}

interface SuperadminGymsDirectoryTenantServiceContract {
  listTenants: (params?: ListParams) => Promise<ListResponse<Tenant>>;
  getTenant: (id: string) => Promise<Tenant>;
  createTenant: (
    payload: CreateTenantInput,
    onProgress?: (step: ProvisioningStepProgress) => void
  ) => Promise<Tenant>;
  updateTenant: (id: string, payload: UpdateTenantInput) => Promise<Tenant>;
  changeAccessStatus: (
    id: string,
    accessStatus: 'ACTIVE' | 'INACTIVE',
    reason: string,
    note?: string
  ) => Promise<Tenant>;
  deleteTenant: (id: string, reason: string, note?: string) => Promise<{ success: boolean }>;
  getPlans: () => Promise<Plan[]>;
  getEvents: (tenantId: string, eventType?: string) => Promise<TenantEvent[]>;
  checkEmailExists: (email: string) => Promise<boolean>;
}

export const tenantService: SuperadminGymsDirectoryTenantServiceContract = {
  listTenants: async (params?: ListParams): Promise<ListResponse<Tenant>> => {
    const response = await gymsApi.fetchGyms(toListQuery(params));
    assertSuccess(response);
    const data = (response.data ?? []).map(toDirectoryTenant);
    const total = response.meta?.total ?? data.length;
    const page = response.meta?.page ?? params?.page ?? DEFAULT_PAGE;
    const limit = response.meta?.limit ?? params?.limit ?? DEFAULT_LIMIT;
    const totalPages = response.meta?.totalPages ?? Math.max(Math.ceil(total / limit), 1);
    return { data, total, page, limit, totalPages };
  },

  getTenant: async (id: string): Promise<Tenant> => {
    const response = await gymsApi.fetchGymById(id);
    assertSuccess(response);
    if (!response.data) throw new Error('Gym not found.');
    return toDirectoryTenant(response.data);
  },

  createTenant: async (
    payload: CreateTenantInput,
    onProgress?: (step: ProvisioningStepProgress) => void
  ): Promise<Tenant> => {
    onProgress?.({
      stepIndex: 0,
      totalSteps: 1,
      stepKey: 'database',
      label: 'Database',
      status: 'running',
      message: 'Sending provisioning request...',
    });
    const response = await gymsApi.provisionGym(toProvisionBody(payload), newIdempotencyKey());
    assertSuccess(response);
    if (!response.data) throw new Error('Provisioning returned no tenant.');
    onProgress?.({
      stepIndex: 0,
      totalSteps: 1,
      stepKey: 'database',
      label: 'Database',
      status: 'success',
      message: 'Tenant database provisioned.',
    });
    return toDirectoryTenant(response.data);
  },

  updateTenant: async (id: string, payload: UpdateTenantInput): Promise<Tenant> => {
    const response = await gymsApi.updateGym(id, toUpdateBody(payload), newIdempotencyKey());
    assertSuccess(response);
    if (!response.data) throw new Error('Gym not found.');
    return toDirectoryTenant(response.data);
  },

  changeAccessStatus: async (id, accessStatus) => {
    const response = await gymsApi.updateGymStatus(
      id,
      accessStatus === 'ACTIVE' ? 'ACTIVE' : 'SUSPENDED',
      newIdempotencyKey()
    );
    assertSuccess(response);
    if (!response.data) throw new Error('Gym not found.');
    return toDirectoryTenant(response.data);
  },

  deleteTenant: async (id) => {
    const response = await gymsApi.deleteGym(id, newIdempotencyKey());
    assertSuccess(response);
    return { success: true };
  },

  getPlans: async (): Promise<Plan[]> => {
    const response = await gymsApi.fetchSubscriptionPlans();
    assertSuccess(response);
    return (response.data ?? []).map(toDirectoryPlan);
  },

  /**
   * @description The backend has no tenant event endpoint yet, so this call fails loudly.
   * @invariant Never returns invented audit data.
   */
  getEvents: async (): Promise<TenantEvent[]> => {
    throw new Error('Tenant history is not available from the backend yet.');
  },

  /**
   * @description The backend has no email-exists endpoint yet, so this call fails loudly.
   * @invariant Never invents a duplicate-email answer.
   */
  checkEmailExists: async (): Promise<boolean> => {
    throw new Error('Email availability check is not available from the backend yet.');
  },
};
