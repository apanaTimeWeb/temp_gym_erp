// RESPONSIBILITY: Pure domain aggregator composing autonomous admin-security sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminSecurityModule -> SecurityPermissionsManagementModule, SecurityAuditLogsExplorerModule.

import { Module } from '@nestjs/common';

import { SecurityAuditLogsExplorerModule } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/security-audit-logs-explorer.module';
import { SecurityPermissionsManagementModule } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/security-permissions-management.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [SecurityPermissionsManagementModule, SecurityAuditLogsExplorerModule],
  exports: [SecurityPermissionsManagementModule, SecurityAuditLogsExplorerModule],
})
export class AdminSecurityModule {}
