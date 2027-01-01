// RESPONSIBILITY: Root role container module composing ManagerCoreModule and active manager-modules (Rule 2).
// FLOW: AppModule imports BackendManagerModule -> mounts completed manager domain modules incrementally.

import { Module } from '@nestjs/common';

import { ManagerCoreModule } from '@/backend-manager/manager-core/manager-core.module';
import { ManagerAttendanceModule } from '@/backend-manager/manager-modules/manager-attendance/manager-attendance.module';
import { ManagerCommunicationsModule } from '@/backend-manager/manager-modules/manager-communications/manager-communications.module';
import { ManagerDashboardModule } from '@/backend-manager/manager-modules/manager-dashboard/manager-dashboard.module';
import { ManagerFinanceExpensesModule } from '@/backend-manager/manager-modules/manager-finance-expenses/manager-finance-expenses.module';
import { ManagerGrievancesModule } from '@/backend-manager/manager-modules/manager-grievances/manager-grievances.module';
import { ManagerHelpSupportModule } from '@/backend-manager/manager-modules/manager-help-support/manager-help-support.module';
import { ManagerInquiriesCrmModule } from '@/backend-manager/manager-modules/manager-inquiries-crm/manager-inquiries-crm.module';
import { ManagerMaintenanceModule } from '@/backend-manager/manager-modules/manager-maintenance/manager-maintenance.module';
import { ManagerMembersModule } from '@/backend-manager/manager-modules/manager-members/manager-members.module';
import { ManagerMembershipPlansModule } from '@/backend-manager/manager-modules/manager-membership-plans/manager-membership-plans.module';
import { ManagerReportsReferralsModule } from '@/backend-manager/manager-modules/manager-reports-referrals/manager-reports-referrals.module';
import { ManagerSalesBillingModule } from '@/backend-manager/manager-modules/manager-sales-billing/manager-sales-billing.module';
import { ManagerSchedulePersonalTrainingModule } from '@/backend-manager/manager-modules/manager-schedule-personal-training/manager-schedule-personal-training.module';
import { ManagerStaffHrModule } from '@/backend-manager/manager-modules/manager-staff-hr/manager-staff-hr.module';
import { ManagerWorkoutDietLibraryModule } from '@/backend-manager/manager-modules/manager-workout-diet-library/manager-workout-diet-library.module';

/** Role module for backend-manager (mounts completed domains incrementally; zero exports). */
@Module({
  imports: [
    ManagerCoreModule,
    ManagerAttendanceModule,
    ManagerInquiriesCrmModule,
    ManagerGrievancesModule,
    ManagerMaintenanceModule,
    ManagerHelpSupportModule,
    ManagerCommunicationsModule,
    ManagerDashboardModule,
    ManagerFinanceExpensesModule,
    ManagerMembersModule,
    ManagerMembershipPlansModule,
    ManagerReportsReferralsModule,
    ManagerSalesBillingModule,
    ManagerSchedulePersonalTrainingModule,
    ManagerStaffHrModule,
    ManagerWorkoutDietLibraryModule,
  ],
})
export class BackendManagerModule {}
