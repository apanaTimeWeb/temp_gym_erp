'use client';
// DATA FLOW: Inputs enter useSuperadminBillingUsageMetersDashboardPage, flow through its feature-owned state/API dependencies, and return typed UI state/actions to the owning Superadmin feature.
// RESPONSIBILITY: Owns Usage Meters query state for search and page parameters.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';

import { usePermissions } from '@/lib/usePermissions';

import { usageMetersApi } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/api/superadmin_billing_usage_meters_dashboard.api';
import { SUPERADMIN_BILLING_USAGE_METERS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/api/superadmin_billing_usage_meters_dashboard.query_keys';

const UNSAFE_ERROR_PATTERN =
  /(?:stack|trace|sql|prisma|postgres|mongodb|mongoose|sequelize|syntaxerror|typeerror|referenceerror|econnrefused|etimedout|enotfound|internal server|exception|at\s+\S+\s*\()/i;

function resolveUsageMetersErrorMessage(response: { message?: string; statusCode?: number }): string {
  if (typeof response.statusCode === 'number' && response.statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return 'Failed to load usage meters';
  }
  const msg = typeof response.message === 'string' ? response.message.trim() : '';
  if (!msg || UNSAFE_ERROR_PATTERN.test(msg)) return 'Failed to load usage meters';
  return msg;
}

export function useSuperadminBillingUsageMetersDashboardPage(params: Record<string, string>, enabled = true) {
  const { user } = usePermissions();
  const scope = useMemo(() => ({ tenantId: user?.tenantId, userId: user?.id }), [user?.tenantId, user?.id]);
  return useQuery({
    queryKey: SUPERADMIN_BILLING_USAGE_METERS_QUERY_KEYS.scopedList(scope, params),
    placeholderData: (previousData, previousQuery) => {
      const prevScope = previousQuery?.queryKey?.[1] as { tenantId?: string; userId?: string } | undefined;
      if (prevScope?.tenantId !== (scope.tenantId ?? 'global') || prevScope?.userId !== (scope.userId ?? 'anonymous')) return undefined;
      return previousData;
    },
    queryFn: async () => {
      const response = await usageMetersApi.fetchUsageMeters(params);
      if (!response.success) {
        throw new Error(resolveUsageMetersErrorMessage(response));
      }
      return response;
    },
    enabled,
  });
}
