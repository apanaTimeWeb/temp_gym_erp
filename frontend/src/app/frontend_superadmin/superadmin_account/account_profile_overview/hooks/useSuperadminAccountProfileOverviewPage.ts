'use client';

// DATA FLOW: Profile route → useSuperadminAccountProfileOverviewPage → profile query + dedicated mutation hooks → view components.
// RESPONSIBILITY: Orchestrates profile server state, idempotent profile mutation intents, and data-export actions.

import { useRef } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { superadminProfileApi } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.api';
import { SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.query_keys';
import { useSuperadminAccountProfileOverviewDataExportMutation } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewDataExportMutation';
import { useSuperadminAccountProfileOverviewUpdateProfileMutation } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewUpdateProfileMutation';
import { createSuperadminAccountProfileOverviewFormApiError } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/utils/SuperadminAccountProfileOverviewFormApiErrors';
import { usePermissions } from '@/lib/usePermissions';

import type { UpdateSuperadminAccountProfilePayload } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview.types';

function computeSaltedFingerprint(salt: string, input: string): string {
  const source = `${salt}:${input}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

/**
 * @description Owns profile server-state loading and mutation intent coordination for account_profile_overview.
 * @dependencies Uses superadminProfileApi, SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS, and dedicated mutation hooks.
 * @edge-case Reuses the exact same UUIDv4 idempotency key on retries of the same payload intent and propagates structured FormApiErrors.
 */
export function useSuperadminAccountProfileOverviewPage() {
  const t = useTranslations('superadmin_account_profile_overview');
  const { user } = usePermissions();
  const queryKey = SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS.scoped({
    tenantId: user?.tenantId,
    userId: user?.id,
  });
  const idempotencyKeysRef = useRef(new Map<string, { fingerprint: string; key: string }>());
  const intentFingerprintSaltRef = useRef<string | null>(null);

  const getIntentKey = async (scope: string, payload: unknown): Promise<string> => {
    intentFingerprintSaltRef.current ??= crypto.randomUUID();
    const serializedPayload = JSON.stringify(payload);
    let fingerprint: string;
    if (globalThis.crypto?.subtle && typeof TextEncoder !== 'undefined') {
      const bytes = new TextEncoder().encode(`${intentFingerprintSaltRef.current}:${serializedPayload}`);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
      fingerprint = Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, '0')).join('');
    } else {
      // Deterministic salted fallback guarantees retries reuse the exact same key even without SubtleCrypto.
      fingerprint = computeSaltedFingerprint(intentFingerprintSaltRef.current, serializedPayload);
    }
    const current = idempotencyKeysRef.current.get(scope);
    if (current?.fingerprint === fingerprint) return current.key;
    const key = crypto.randomUUID();
    idempotencyKeysRef.current.set(scope, { fingerprint, key });
    return key;
  };

  const clearIntentKey = (scope: string) => idempotencyKeysRef.current.delete(scope);

  const {
    data: profileRes,
    isPending: profileLoading,
    isError: profileError,
    refetch: refetchProfile,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await superadminProfileApi.fetchProfile();
      if (!response.success) {
        throw createSuperadminAccountProfileOverviewFormApiError(response, t('ui.profile_could_not_be_loaded'));
      }
      return response;
    },
  });

  const profile = profileRes?.data ?? null;
  const updateProfileMutation = useSuperadminAccountProfileOverviewUpdateProfileMutation();
  const dataExportMutation = useSuperadminAccountProfileOverviewDataExportMutation();

  const updatePersonalProfile = async (payload: UpdateSuperadminAccountProfilePayload): Promise<void> => {
    const idempotencyKey = await getIntentKey('profile', payload);
    await updateProfileMutation.mutateAsync({ payload, idempotencyKey });
    clearIntentKey('profile');
  };

  return {
    profile,
    profileLoading,
    profileError,
    refetchProfile,
    isSavingPersonal: updateProfileMutation.isPending,
    updatePersonalProfile,
    requestFullDataExport: dataExportMutation.requestExport,
    isRequestingDataExport: dataExportMutation.isRequesting,
    dataExportCompletionState: dataExportMutation.completionState,
  };
}
