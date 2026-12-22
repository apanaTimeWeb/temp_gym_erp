'use client';

// DATA FLOW: Security route → useSuperadminAccountSecurityPage → profile status query & security mutation hooks → SuperadminAccountSecurityMain.
// RESPONSIBILITY: Coordinates security query state and idempotent password/2FA mutation intents without retaining passwords in state.

import { useRef } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { superadminProfileApi } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.api';
import { SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.query_keys';
import { useSuperadminAccountSecurityToggleTwoFactorMutation } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityToggleTwoFactorMutation';
import { useSuperadminAccountSecurityUpdatePasswordMutation } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityUpdatePasswordMutation';
import { createSuperadminAccountSecurityFormApiError } from '@/app/frontend_superadmin/superadmin_account/account_security/utils/SuperadminAccountSecurityFormApiErrors';
import { usePermissions } from '@/lib/usePermissions';

import type {
  Toggle2FAPayload,
  UpdateSuperadminPasswordPayload,
} from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security.types';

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
 * @description Owns security-status query loading and idempotent password/2FA mutation orchestration for account_security.
 * @dependencies Uses superadminProfileApi, SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS, and dedicated mutation hooks.
 * @edge-case Stores only salted SHA-256/FNV-1a digests (never plaintext passwords) to reuse UUIDv4 idempotency keys across retries.
 */
export function useSuperadminAccountSecurityPage() {
  const t = useTranslations('superadmin_account_security');
  const { user } = usePermissions();
  const queryKey = SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS.scoped({
    tenantId: user?.tenantId,
    userId: user?.id,
  });
  const keys = useRef(new Map<string, { fingerprint: string; key: string }>());
  const salt = useRef<string | null>(null);

  const intentKey = async (scope: string, payload: unknown): Promise<string> => {
    salt.current ??= crypto.randomUUID();
    const serialized = JSON.stringify(payload);
    let fingerprint: string;
    if (globalThis.crypto?.subtle && typeof TextEncoder !== 'undefined') {
      const input = new TextEncoder().encode(`${salt.current}:${serialized}`);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', input);
      fingerprint = Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, '0')).join('');
    } else {
      fingerprint = computeSaltedFingerprint(salt.current, serialized);
    }
    const previous = keys.current.get(scope);
    if (previous?.fingerprint === fingerprint) return previous.key;
    const key = crypto.randomUUID();
    keys.current.set(scope, { fingerprint, key });
    return key;
  };

  const {
    data: profile = null,
    isPending: profileLoading,
    isError: profileError,
    refetch: refetchProfile,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await superadminProfileApi.fetchProfile();
      if (!response.success) {
        throw createSuperadminAccountSecurityFormApiError(response, t('ui.profile_could_not_be_loaded'));
      }
      return response.data;
    },
  });

  const passwordMutation = useSuperadminAccountSecurityUpdatePasswordMutation();
  const factorMutation = useSuperadminAccountSecurityToggleTwoFactorMutation();

  const mutatePassword = async (payload: UpdateSuperadminPasswordPayload): Promise<void> => {
    const key = await intentKey('password', payload);
    await passwordMutation.mutateAsync({ payload, idempotencyKey: key });
    keys.current.delete('password');
  };

  const mutateFactor = async (payload: Toggle2FAPayload): Promise<void> => {
    const key = await intentKey('factor', payload);
    await factorMutation.mutateAsync({ payload, idempotencyKey: key });
    keys.current.delete('factor');
  };

  return {
    profile,
    profileLoading,
    profileError,
    refetchProfile,
    isSavingPassword: passwordMutation.isPending,
    isTogglingTwoFA: factorMutation.isPending,
    mutatePassword,
    mutateFactor,
  };
}
