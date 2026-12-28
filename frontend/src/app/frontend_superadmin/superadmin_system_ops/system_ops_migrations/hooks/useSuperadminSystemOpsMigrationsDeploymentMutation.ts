'use client';
// RESPONSIBILITY: Owns the schema migration deployment mutation and cache reconciliation.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

import { usePermissions } from '@/lib/usePermissions';

import { migrationsApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/api/superadmin_system_ops_migrations.api';
import { SUPERADMIN_SYSTEM_OPS_MIGRATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/api/superadmin_system_ops_migrations.query_keys';
import { sanitizeSuperadminMigrationsMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/utils/SuperadminSystemOpsMigrationsFeedback';

export class MigrationDomainActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MigrationDomainActionError';
  }
}

/**
 * @description Runs the confirmed migration deployment mutation and reconciles session-scoped migration server state.
 * @dependencies Uses migrations API, usePermissions scope, masked error feedback, and stable toast IDs.
 * @edge-case Reuses the same key for one deployment intent and never leaks 5xx/SQL/stack details.
 */
export function useSuperadminSystemOpsMigrationsDeploymentMutation() {
  const t = useTranslations('superadmin_system_ops_migrations');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const cacheScope = { userId: user?.id, role: user?.role, tenantId: user?.tenantId };
  return useMutation({
    mutationFn: async ({ targetVersion, idempotencyKey }: { targetVersion: string; idempotencyKey: string }) => {
      const response = await migrationsApi.startMigration(targetVersion, idempotencyKey);
      if (!response.success) {
        throw new MigrationDomainActionError(
          sanitizeSuperadminMigrationsMessage(response.message, t('ui.action_failed_retry'), response.statusCode),
        );
      }
      return response;
    },
    onSuccess: (response) => {
      toast.success(sanitizeSuperadminMigrationsMessage(response.message, t('state.success')), {
        id: 'superadmin-migrations-deploy-success',
      });
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SYSTEM_OPS_MIGRATIONS_QUERY_KEYS.scopedList(cacheScope) });
    },
    onError: (error: unknown) => {
      const message = error instanceof MigrationDomainActionError
        ? sanitizeSuperadminMigrationsMessage(error.message, t('ui.action_failed_retry'))
        : t('ui.action_failed_retry');
      toast.error(message, { id: 'superadmin-migrations-deploy-error' });
    },
  });
}
