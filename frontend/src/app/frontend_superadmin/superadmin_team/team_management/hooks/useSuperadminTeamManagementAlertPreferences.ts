'use client';
// DATA FLOW: Inputs enter useSuperadminTeamManagementAlertPreferences → API → scoped Query invalidation → Team panel.
// RESPONSIBILITY: Owns Team alert-preference mutation, UUIDv4 retry-stable idempotency, safe error masking, and scoped cache reconciliation.

import { useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';

import { updateTeamAlertPreferences } from '@/app/frontend_superadmin/superadmin_team/team_management/api/superadmin_team_management.api';
import { SUPERADMIN_TEAM_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_team/team_management/api/superadmin_team_management.query_keys';
import { usePermissions } from '@/lib/usePermissions';

import type { SuperadminTeamAlertPreferenceUpdate } from '@/app/frontend_superadmin/superadmin_team/team_management/types/superadmin_team_management.types';

const UNSAFE_ERROR_PATTERN =
  /\b(TypeError|ReferenceError|SyntaxError|RangeError|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|SQLSTATE|stack\s*trace)\b|\bat\s+\S+\s*\(/i;

export class SuperadminTeamAlertPreferenceApiError extends Error {
  statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'SuperadminTeamAlertPreferenceApiError';
    this.statusCode = statusCode;
  }
}

function sanitizeAlertErrorMessage(rawMessage: string | undefined, statusCode: number | undefined, fallback: string): string {
  const trimmed = rawMessage?.trim() ?? '';
  if (!trimmed) return fallback;
  if (typeof statusCode === 'number' && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) return fallback;
  if (UNSAFE_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

export function getSafeSuperadminTeamAlertPreferenceErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof SuperadminTeamAlertPreferenceApiError) {
    return sanitizeAlertErrorMessage(error.message, error.statusCode, fallback);
  }
  return fallback;
}

interface SuperadminTeamAlertPreferenceIntent {
  identity: string;
  idempotencyKey: string;
}

/**
 * @description Persists alert preferences with one UUIDv4 idempotency key per normalized payload intent.
 * @dependencies Uses updateTeamAlertPreferences, SUPERADMIN_TEAM_QUERY_KEYS.scopedOverview, and usePermissions().
 * @edge-case Reuses the same key on unchanged retries, guards concurrent submits, and masks 5xx/internal error strings.
 */
export function useSuperadminTeamManagementAlertPreferences() {
  const intentRef = useRef<SuperadminTeamAlertPreferenceIntent | null>(null);
  const queryClient = useQueryClient();
  const t = useTranslations('superadmin_team');
  const { user } = usePermissions();
  const scopedKey = SUPERADMIN_TEAM_QUERY_KEYS.scopedOverview({
    tenantId: user?.tenantId,
    userId: user?.id,
  });

  const mutation = useMutation({
    mutationFn: async ({
      preferences,
      identity,
      idempotencyKey,
    }: {
      preferences: SuperadminTeamAlertPreferenceUpdate[];
      identity: string;
      idempotencyKey: string;
    }) => {
      const response = await updateTeamAlertPreferences(preferences, idempotencyKey);
      if (!response.success) {
        const safeMessage = sanitizeAlertErrorMessage(
          response.message,
          response.statusCode,
          t('ui.save_preferences_failed'),
        );
        throw new SuperadminTeamAlertPreferenceApiError(safeMessage, response.statusCode);
      }
      if (intentRef.current?.identity === identity) intentRef.current = null;
      return response;
    },
    onSuccess: async () => {
      // A successful save remains successful even if a follow-up cache refresh fails.
      await Promise.allSettled([queryClient.invalidateQueries({ queryKey: scopedKey })]);
    },
  });

  const savePreferences = (preferences: SuperadminTeamAlertPreferenceUpdate[]) => {
    const identity = JSON.stringify(
      [...preferences]
        .map(({ name, enabled }) => ({ name, enabled }))
        .sort((left, right) => left.name.localeCompare(right.name)),
    );
    if (intentRef.current?.identity !== identity) {
      intentRef.current = { identity, idempotencyKey: crypto.randomUUID() };
    }
    return mutation.mutateAsync({ preferences, identity, idempotencyKey: intentRef.current.idempotencyKey });
  };

  return { savePreferences, isSaving: mutation.isPending, error: mutation.error };
}
