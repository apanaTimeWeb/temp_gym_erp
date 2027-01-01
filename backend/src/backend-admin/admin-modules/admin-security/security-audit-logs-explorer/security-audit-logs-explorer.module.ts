// RESPONSIBILITY: Feature NestJS module for admin-security/security-audit-logs-explorer (strict read-only; zero exports).
// FLOW: AdminSecurityModule imports SecurityAuditLogsExplorerModule.

import { Module } from '@nestjs/common';

import { AdminSecurityAuditLogsExplorerQueryController } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-controllers/admin-security-audit-logs-explorer-query.controller';
import { AdminSecurityAuditLogsExplorerReadRepository } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-repositories/admin-security-audit-logs-explorer-read.repository';
import { AdminSecurityAuditLogsExplorerQueryService } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-services/admin-security-audit-logs-explorer-query.service';

/** Autonomous read-only audit logs explorer module (3/7 core infra slots; zero sibling imports). */
@Module({
  controllers: [AdminSecurityAuditLogsExplorerQueryController],
  providers: [
    AdminSecurityAuditLogsExplorerReadRepository,
    AdminSecurityAuditLogsExplorerQueryService,
  ],
})
export class SecurityAuditLogsExplorerModule {}
