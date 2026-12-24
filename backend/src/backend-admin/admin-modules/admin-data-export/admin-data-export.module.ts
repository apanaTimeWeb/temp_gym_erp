// RESPONSIBILITY: Pure domain aggregator composing autonomous admin-data-export sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminDataExportModule -> DataExportRequestsModule.

import { Module } from '@nestjs/common';

import { DataExportRequestsModule } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/data-export-requests.module';

/** Pure aggregator module — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [DataExportRequestsModule],
  exports: [DataExportRequestsModule],
})
export class AdminDataExportModule {}
