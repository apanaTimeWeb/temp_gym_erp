// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-membership-plans (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerMembershipPlansModule -> mounts MembershipLifecycleModule.

import { Module } from '@nestjs/common';

import { MembershipLifecycleModule } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [MembershipLifecycleModule],
})
export class ManagerMembershipPlansModule {}
