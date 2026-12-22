"use client";
// RESPONSIBILITY: Coordinates single-flight confirmation and idempotency cleanup for destructive blacklist operations.
// DATA FLOW: confirmed user action -> single-flight lock + confirm modal -> mutation submission -> lock release.

import { useCallback, useRef, useState } from 'react';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_members/members_blacklist_management/hooks/useAdminMembersBlacklistManagementConfirm';
import { useAdminBlacklistStore } from '@/app/frontend_admin/admin_members/members_blacklist_management/state/useAdminMembersBlacklistManagementStore';
import type { AdminConfirmOptions } from '@/app/frontend_admin/admin_members/members_blacklist_management/types/AdminMembersBlacklistManagementConfirmTypes';

export function useAdminBlacklistConfirmRunner(clearIntentKey: (intentId: string) => void) {
  const { confirm } = useAdminNavigationLayoutConfirm();
  const inFlightRef = useRef(false);
  const [operationPending, setOperationPending] = useState(false);

  const runConfirmed = useCallback(async (
    intentId: string,
    options: AdminConfirmOptions,
    submit: () => Promise<unknown>,
  ): Promise<boolean> => {
    if (inFlightRef.current) return false;
    // Zustand's synchronous guard spans the separate hook instances mounted by table/modal/cross-gym.
    if (!useAdminBlacklistStore.getState().tryBeginOperation()) return false;
    inFlightRef.current = true;
    setOperationPending(true);
    let submitted = false;
    try {
      const approved = await confirm(options);
      if (!approved) {
        clearIntentKey(intentId);
        return false;
      }
      submitted = true;
      await submit();
      return true;
    } catch {
      if (!submitted) clearIntentKey(intentId);
      return false;
    } finally {
      inFlightRef.current = false;
      useAdminBlacklistStore.getState().endOperation();
      setOperationPending(false);
    }
  }, [clearIntentKey, confirm]);

  const isOperationLocked = useCallback(
    () => inFlightRef.current || useAdminBlacklistStore.getState().operationPending,
    [],
  );

  return { runConfirmed, operationPending, isOperationLocked };
}
