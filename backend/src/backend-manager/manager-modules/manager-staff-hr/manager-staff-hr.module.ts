// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-staff-hr (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerStaffHrModule -> mounts completed sub-modules incrementally.

import { Module } from '@nestjs/common';

import { PayrollAndLedgerModule } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger.module';
import { StaffDirectoryModule } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [PayrollAndLedgerModule, StaffDirectoryModule],
})
export class ManagerStaffHrModule {}
