'use client';
// DATA FLOW: User intent → module logic hook → query/mutation hooks → module API → scoped query invalidation → UI.
import { useRef } from 'react';

import { useManagerMaintenanceRequestsMutations } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/hooks/useManagerMaintenanceRequestsMutations';
import { useManagerMaintenanceRequestsTickets } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/hooks/useManagerMaintenanceRequestsQueries';
import type { CreateMaintenanceTicketPayload } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/types/manager_maintenance_requests.types';
import { createManagerMaintenanceRequestsIdempotencyKey } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/utils/ManagerMaintenanceRequestsIdempotency';

/**
 * @description Coordinates maintenance feature queries, create/resolve mutations, and per-intent UUIDv4 idempotency keys.
 * @dependencies Uses `useManagerMaintenanceRequestsTickets`, `useManagerMaintenanceRequestsMutations`, and `createManagerMaintenanceRequestsIdempotencyKey`.
 * @edge-case Reuses the same Idempotency-Key when retrying an identical failed intent and rotates to a new key once payload changes or succeeds.
 */
export function useManagerMaintenanceRequestsLogic() {
  const createKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const resolveKeyByIdRef = useRef(new Map<string, string>());
  const { data: tickets = [], isPending, isError, error, refetch } = useManagerMaintenanceRequestsTickets();
  const { createMaintenanceTicket, resolveMaintenanceTicket } = useManagerMaintenanceRequestsMutations();

  const handleCreateTicket = async (payload: CreateMaintenanceTicketPayload): Promise<boolean> => {
    try {
      const signature = JSON.stringify(payload);
      const existing = createKeyRef.current;
      const idempotencyKey =
        existing?.signature === signature ? existing.key : createManagerMaintenanceRequestsIdempotencyKey();
      createKeyRef.current = { signature, key: idempotencyKey };
      const response = await createMaintenanceTicket.mutateAsync({ payload, idempotencyKey });
      if (!response.success) return false;
      if (createKeyRef.current?.key === idempotencyKey) {
        createKeyRef.current = null;
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleResolveTicket = async (id: string): Promise<boolean> => {
    try {
      const idempotencyKey = resolveKeyByIdRef.current.get(id) ?? createManagerMaintenanceRequestsIdempotencyKey();
      resolveKeyByIdRef.current.set(id, idempotencyKey);
      const response = await resolveMaintenanceTicket.mutateAsync({ id, idempotencyKey });
      if (!response.success) return false;
      resolveKeyByIdRef.current.delete(id);
      return true;
    } catch {
      return false;
    }
  };

  return {
    tickets,
    isPending,
    isError,
    error,
    reload: refetch,
    createTicket: handleCreateTicket,
    resolveTicket: handleResolveTicket,
    createError: createMaintenanceTicket.error ?? null,
    isCreating: createMaintenanceTicket.isPending,
    isResolving: resolveMaintenanceTicket.isPending,
  };
}
