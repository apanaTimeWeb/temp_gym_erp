'use client';

import { useContext } from 'react';

import { QueryClient, QueryClientContext, keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { tenantService } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/services/SuperadminGymsDirectoryTenantService';
import type {
  ListParams,
  UpdateTenantInput,
} from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/types/SuperadminGymsDirectoryTenantTypes';

const fallbackQueryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

export function useSafeQueryClient(): QueryClient {
  return useContext(QueryClientContext) ?? fallbackQueryClient;
}

export const TENANT_QUERY_KEYS = {
  all: ['tenants'] as const,
  lists: () => [...TENANT_QUERY_KEYS.all, 'list'] as const,
  list: (params?: ListParams) => [...TENANT_QUERY_KEYS.lists(), params] as const,
  details: () => [...TENANT_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...TENANT_QUERY_KEYS.details(), id] as const,
  events: (id: string, eventType?: string) => [...TENANT_QUERY_KEYS.detail(id), 'events', eventType] as const,
  plans: () => ['plans'] as const,
};

export function useTenants(params?: ListParams) {
  const queryClient = useSafeQueryClient();
  return useQuery(
    {
      queryKey: TENANT_QUERY_KEYS.list(params),
      queryFn: () => tenantService.listTenants(params),
      placeholderData: keepPreviousData,
    },
    queryClient
  );
}

export function useTenant(id?: string) {
  const queryClient = useSafeQueryClient();
  return useQuery(
    {
      queryKey: TENANT_QUERY_KEYS.detail(id || ''),
      queryFn: () => (id ? tenantService.getTenant(id) : Promise.reject(new Error('Missing id'))),
      enabled: Boolean(id),
    },
    queryClient
  );
}

export function useTenantEvents(tenantId?: string, eventType?: string) {
  const queryClient = useSafeQueryClient();
  return useQuery(
    {
      queryKey: TENANT_QUERY_KEYS.events(tenantId || '', eventType),
      queryFn: () => (tenantId ? tenantService.getEvents(tenantId, eventType) : Promise.resolve([])),
      enabled: Boolean(tenantId),
    },
    queryClient
  );
}

export function usePlans() {
  const queryClient = useSafeQueryClient();
  return useQuery(
    {
      queryKey: TENANT_QUERY_KEYS.plans(),
      queryFn: () => tenantService.getPlans(),
      staleTime: 1000 * 60 * 10,
    },
    queryClient
  );
}

export function useChangeAccessStatus() {
  const queryClient = useSafeQueryClient();
  return useMutation(
    {
      mutationFn: ({
        id,
        accessStatus,
        reason,
        note,
        idempotencyKey,
      }: {
        id: string;
        accessStatus: 'ACTIVE' | 'INACTIVE';
        reason: string;
        note?: string;
        idempotencyKey?: string;
      }) => tenantService.changeAccessStatus(id, accessStatus, reason, note, idempotencyKey),
      onSuccess: (updated) => {
        queryClient.invalidateQueries({ queryKey: TENANT_QUERY_KEYS.lists() });
        queryClient.setQueryData(TENANT_QUERY_KEYS.detail(updated.id), updated);
        queryClient.invalidateQueries({ queryKey: [...TENANT_QUERY_KEYS.detail(updated.id), 'events'] });
      },
    },
    queryClient
  );
}

export function useUpdateTenant() {
  const queryClient = useSafeQueryClient();
  return useMutation(
    {
      mutationFn: ({ id, payload, idempotencyKey }: { id: string; payload: UpdateTenantInput; idempotencyKey?: string }) =>
        tenantService.updateTenant(id, payload, idempotencyKey),
      onSuccess: (updated) => {
        queryClient.invalidateQueries({ queryKey: TENANT_QUERY_KEYS.lists() });
        queryClient.setQueryData(TENANT_QUERY_KEYS.detail(updated.id), updated);
        queryClient.invalidateQueries({ queryKey: [...TENANT_QUERY_KEYS.detail(updated.id), 'events'] });
      },
    },
    queryClient
  );
}

export function useDeleteTenant() {
  const queryClient = useSafeQueryClient();
  return useMutation(
    {
      mutationFn: ({ id, reason, note, idempotencyKey }: { id: string; reason: string; note?: string; idempotencyKey?: string }) =>
        tenantService.deleteTenant(id, reason, note, idempotencyKey),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: TENANT_QUERY_KEYS.lists() });
      },
    },
    queryClient
  );
}
