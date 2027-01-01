// RESPONSIBILITY: Pure aggregator module composing autonomous admin-settings sub-modules (Rule 0A.2).
// FLOW: BackendAdminModule -> AdminSettingsModule -> SettingsManagementModule.

import { Module } from '@nestjs/common';

import { SettingsManagementModule } from '@/backend-admin/admin-modules/admin-settings/settings-management/settings-management.module';

/** Pure domain aggregator — zero controllers, services, repositories, or DTOs at domain root. */
@Module({
  imports: [SettingsManagementModule],
  exports: [SettingsManagementModule],
})
export class AdminSettingsModule {}
