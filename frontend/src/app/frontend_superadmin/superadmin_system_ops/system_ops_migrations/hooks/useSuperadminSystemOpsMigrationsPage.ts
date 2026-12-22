'use client';
// DATA FLOW: migration route → query state + dedicated deployment mutation → user-visible migration table.
// RESPONSIBILITY: Owns migration page state/query/confirmation orchestration; mutation execution is delegated.
import { useRef } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';
import { usePermissions } from '@/lib/usePermissions';

import { migrationsApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/api/superadmin_system_ops_migrations.api';
import { SUPERADMIN_SYSTEM_OPS_MIGRATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/api/superadmin_system_ops_migrations.query_keys';
import { useSuperadminSystemOpsMigrationsDeploymentMutation } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/hooks/useSuperadminSystemOpsMigrationsDeploymentMutation';
import { sanitizeSuperadminMigrationsMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/utils/SuperadminSystemOpsMigrationsFeedback';

/**
 * @description Coordinates session-scoped migration list queries, fail-closed confirmations, and double-submit-safe deployment triggers.
 * @dependencies Uses migrations API, scoped query keys, usePermissions, ConfirmProvider, and masked error feedback.
 * @edge-case Retains the same UUID idempotency key on retry and clears it on cancel/success.
 */
export function useSuperadminSystemOpsMigrationsPage() {
  const t = useTranslations('superadmin_system_ops_migrations');
  const { confirm } = useConfirm();
  const { user } = usePermissions();
  const cacheScope = { userId: user?.id, role: user?.role, tenantId: user?.tenantId };
  const idempotencyIntentRef = useRef<{ targetVersion: string; idempotencyKey: string } | null>(null);
  const migrationsQuery = useQuery({
    queryKey: SUPERADMIN_SYSTEM_OPS_MIGRATIONS_QUERY_KEYS.scopedList(cacheScope),
    queryFn: async () => {
      const response = await migrationsApi.fetchMigrations();
      if (!response.success) {
        throw new Error(sanitizeSuperadminMigrationsMessage(response.message, t('state.error'), response.statusCode));
      }
      return response;
    },
  });
  const deploymentMutation = useSuperadminSystemOpsMigrationsDeploymentMutation();

  const requestDeployment = async (targetVersion: string): Promise<boolean> => {
    const normalizedVersion = targetVersion.trim();
    if (!normalizedVersion || deploymentMutation.isPending) return false;
    const confirmed = await confirm({
      title: t('ui.confirm_deploy_schema_title'),
      message: t('ui.confirm_deploy_schema_message', { version: normalizedVersion }),
      confirmText: t('ui.deploy_schema_action'),
      cancelText: t('ui.cancel_action'),
      type: 'warning',
    }).catch(() => false);
    if (!confirmed || deploymentMutation.isPending) {
      if (!confirmed && idempotencyIntentRef.current?.targetVersion === normalizedVersion) idempotencyIntentRef.current = null;
      return false;
    }
    if (idempotencyIntentRef.current?.targetVersion !== normalizedVersion) {
      idempotencyIntentRef.current = { targetVersion: normalizedVersion, idempotencyKey: crypto.randomUUID() };
    }
    const intent = idempotencyIntentRef.current;
    if (!intent || intent.targetVersion !== normalizedVersion) return false;
    try {
      const response = await deploymentMutation.mutateAsync({ targetVersion: normalizedVersion, idempotencyKey: intent.idempotencyKey });
      if (!response.success) return false;
      idempotencyIntentRef.current = null;
      return true;
    } catch {
      return false;
    }
  };

  return {
    migrations: migrationsQuery.data?.data ?? [],
    isPending: migrationsQuery.isPending,
    isError: migrationsQuery.isError,
    isDeploying: deploymentMutation.isPending,
    requestDeployment,
    refetch: migrationsQuery.refetch,
  };
}
