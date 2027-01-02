// RESPONSIBILITY: Autonomous NestJS sub-module for member-account/account-overview (Rules 0A.2, 0E).
// FLOW: MemberAccountModule imports AccountOverviewModule.

import { Module } from '@nestjs/common';

import { MemberAccountOverviewCommandController } from '@/backend-member/member-modules/member-account/account-overview/account-overview-controllers/member-account-overview-command.controller';
import { MemberAccountOverviewQueryController } from '@/backend-member/member-modules/member-account/account-overview/account-overview-controllers/member-account-overview-query.controller';
import { MemberAccountOverviewReadRepository } from '@/backend-member/member-modules/member-account/account-overview/account-overview-repositories/member-account-overview-read.repository';
import { MemberAccountOverviewWriteRepository } from '@/backend-member/member-modules/member-account/account-overview/account-overview-repositories/member-account-overview-write.repository';
import { MemberAccountOverviewCommandService } from '@/backend-member/member-modules/member-account/account-overview/account-overview-services/member-account-overview-command.service';
import { MemberAccountOverviewQueryService } from '@/backend-member/member-modules/member-account/account-overview/account-overview-services/member-account-overview-query.service';

/** Autonomous sub-module owning self-service Member Portal endpoints. */
@Module({
  controllers: [MemberAccountOverviewQueryController, MemberAccountOverviewCommandController],
  providers: [
    MemberAccountOverviewReadRepository,
    MemberAccountOverviewWriteRepository,
    MemberAccountOverviewQueryService,
    MemberAccountOverviewCommandService,
  ],
})
export class AccountOverviewModule {}
