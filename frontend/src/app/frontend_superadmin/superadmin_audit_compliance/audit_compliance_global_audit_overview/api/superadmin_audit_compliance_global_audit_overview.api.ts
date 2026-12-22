import { z } from 'zod';

import { superadminGlobalAuditApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/api/superadmin_audit_compliance_global_audit_overview_api_fetch.api';
import { SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/config/superadmin_audit_compliance_global_audit_overview.url_config';
import { SuperadminAuditComplianceGlobalAuditListResponseSchema } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/schemas/superadmin_audit_compliance_global_audit_overview_api_response.schemas';
import { AuditLogSchema } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/schemas/superadmin_audit_compliance_global_audit_overview_contract.schemas';

import type {
  AuditLog,
  GlobalAuditListMeta,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/types/superadmin_audit_compliance_global_audit_overview.types';
import type { ApiResponse } from '@/lib/api';

function buildQuerySuffix(params?: Record<string, string>): string {
  if (!params) return '';
  const serialized = new URLSearchParams(params).toString();
  return serialized ? `?${serialized}` : '';
}

/** Server API client for Global Audit paginated ledger reads. */
export const auditLogsApi = {
  fetchGlobalLogs: (params?: Record<string, string>) =>
    apiFetch<AuditLog[]>(
      `${SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT_OVERVIEW_API.BASE}${buildQuerySuffix(params)}`,
      {
        method: 'GET',
        dataSchema: z.array(AuditLogSchema),
        responseSchema: SuperadminAuditComplianceGlobalAuditListResponseSchema(z.array(AuditLogSchema)),
      },
    ) as Promise<ApiResponse<AuditLog[]> & { meta: GlobalAuditListMeta }>,
};
