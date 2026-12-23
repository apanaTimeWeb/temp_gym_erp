// RESPONSIBILITY: Coordinates pagination normalization, immutable audit ledger lookup, and wire envelope meta (Rules 12, 94).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> { data, meta, message }.

import { Injectable } from '@nestjs/common';

import {
  GLOBAL_AUDIT_PAGINATION,
  SUPERADMIN_GLOBAL_AUDIT_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-constants/superadmin-audit-compliance-global-audit-overview.constants';
import { SuperadminAuditComplianceGlobalAuditOverviewMapper } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-mappers/superadmin-audit-compliance-global-audit-overview.mapper';
import { SuperadminAuditComplianceGlobalAuditOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-repositories/superadmin-audit-compliance-global-audit-overview-read.repository';

import type { SuperadminGlobalAuditQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-dto/superadmin-audit-compliance-global-audit-overview-query.dto';
import type {
  GlobalAuditListMetaWire,
  GlobalAuditLogWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-types/superadmin-audit-compliance-global-audit-overview.types';

/** Read-only service returning paginated sanitized audit log rows with FE-compatible PaginationMeta. */
@Injectable()
export class SuperadminAuditComplianceGlobalAuditOverviewQueryService {
  constructor(
    private readonly readRepo: SuperadminAuditComplianceGlobalAuditOverviewReadRepository,
  ) {}

  /** Fetches filtered immutable audit logs clamped to valid page bounds (totalPages >= 1). */
  async listGlobalAuditLogs(query: SuperadminGlobalAuditQueryDto): Promise<{
    data: GlobalAuditLogWire[];
    meta: GlobalAuditListMetaWire;
    message: string;
  }> {
    const page = query.page ?? GLOBAL_AUDIT_PAGINATION.DEFAULT_PAGE;
    const limit = query.limit ?? GLOBAL_AUDIT_PAGINATION.DEFAULT_LIMIT;
    const result = await this.readRepo.findPage({
      page,
      limit,
      search: query.search && query.search.length > 0 ? query.search : undefined,
      severity: query.severity ?? 'ALL',
      actorType: query.actorType ?? 'ALL',
    });

    const data = result.rows.map((row) =>
      SuperadminAuditComplianceGlobalAuditOverviewMapper.toWire(
        SuperadminAuditComplianceGlobalAuditOverviewMapper.toDomain(row),
      ),
    );
    const meta = SuperadminAuditComplianceGlobalAuditOverviewMapper.buildListMeta(
      result.total,
      result.effectivePage,
      limit,
    );

    return { data, meta, message: SUPERADMIN_GLOBAL_AUDIT_MESSAGES.LOADED };
  }
}
