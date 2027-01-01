// RESPONSIBILITY: Root role container module composing AdminCoreModule and active admin-modules (Rule 2).
// FLOW: AppModule imports BackendAdminModule -> mounts completed admin domain modules incrementally.

import { Module } from '@nestjs/common';

import { AdminCoreModule } from '@/backend-admin/admin-core/admin-core.module';
import { AdminAttendanceModule } from '@/backend-admin/admin-modules/admin-attendance/admin-attendance.module';
import { AdminBillingModule } from '@/backend-admin/admin-modules/admin-billing/admin-billing.module';
import { AdminCommunicationModule } from '@/backend-admin/admin-modules/admin-communication/admin-communication.module';
import { AdminDashboardModule } from '@/backend-admin/admin-modules/admin-dashboard/admin-dashboard.module';
import { AdminDataExportModule } from '@/backend-admin/admin-modules/admin-data-export/admin-data-export.module';
import { AdminFinanceModule } from '@/backend-admin/admin-modules/admin-finance/admin-finance.module';
import { AdminGymsModule } from '@/backend-admin/admin-modules/admin-gyms/admin-gyms.module';
import { AdminHrModule } from '@/backend-admin/admin-modules/admin-hr/admin-hr.module';
import { AdminMembersModule } from '@/backend-admin/admin-modules/admin-members/admin-members.module';
import { AdminProfileModule } from '@/backend-admin/admin-modules/admin-profile/admin-profile.module';
import { AdminReportsModule } from '@/backend-admin/admin-modules/admin-reports/admin-reports.module';
import { AdminSalesModule } from '@/backend-admin/admin-modules/admin-sales/admin-sales.module';
import { AdminSecurityModule } from '@/backend-admin/admin-modules/admin-security/admin-security.module';
import { AdminSettingsModule } from '@/backend-admin/admin-modules/admin-settings/admin-settings.module';

/** Role module for backend-admin (mounts completed domains incrementally; zero exports). */
@Module({
  imports: [
    AdminCoreModule,
    AdminAttendanceModule,
    // Register AdminFinanceModule before AdminBillingModule so static GET /admin/plans/fetchPlanRevenue binds before wildcard GET /admin/plans/:id (BUG-0124).
    AdminFinanceModule,
    AdminBillingModule,
    AdminCommunicationModule,
    AdminDashboardModule,
    AdminDataExportModule,
    AdminGymsModule,
    AdminHrModule,
    AdminMembersModule,
    AdminProfileModule,
    AdminReportsModule,
    AdminSalesModule,
    AdminSecurityModule,
    AdminSettingsModule,
  ],
})
export class BackendAdminModule {}
