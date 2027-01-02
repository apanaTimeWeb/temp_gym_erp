// RESPONSIBILITY: Registers controllers, services, and repositories for membership-lifecycle (Rules 0A.2, 0E).
// FLOW: ManagerMembershipPlansModule imports MembershipLifecycleModule -> mounts /api/v1/manager/plans*.

import { Module } from '@nestjs/common';

import { ManagerMembershipLifecycleCommandController } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-controllers/manager-membership-lifecycle-command.controller';
import { ManagerMembershipLifecycleQueryController } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-controllers/manager-membership-lifecycle-query.controller';
import { ManagerMembershipPlansRepository } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/manager-membership-lifecycle-plans.repository';
import { ManagerMembershipSubscriptionsRepository } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/manager-membership-lifecycle-subscriptions.repository';
import { ManagerMembershipLifecycleOrchestratorService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-orchestrator.service';
import { ManagerMembershipLifecyclePlansService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-plans.service';
import { ManagerMembershipLifecycleQueryService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-query.service';
import { ManagerMembershipLifecycleTransitionsService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-transitions.service';

/** Autonomous sub-module with zero .forRoot() calls and zero sibling business module imports. */
@Module({
  controllers: [
    ManagerMembershipLifecycleQueryController,
    ManagerMembershipLifecycleCommandController,
  ],
  providers: [
    ManagerMembershipPlansRepository,
    ManagerMembershipSubscriptionsRepository,
    ManagerMembershipLifecycleQueryService,
    ManagerMembershipLifecyclePlansService,
    ManagerMembershipLifecycleOrchestratorService,
    ManagerMembershipLifecycleTransitionsService,
  ],
})
export class MembershipLifecycleModule {}
