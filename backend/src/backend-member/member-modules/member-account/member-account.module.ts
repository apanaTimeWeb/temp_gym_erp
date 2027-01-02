// RESPONSIBILITY: Pure Domain Aggregator Module for member-account (Domain Quarantine — Rule 0A.2).
// FLOW: BackendMemberModule imports MemberAccountModule -> aggregates account-overview sub-module.

import { Module } from '@nestjs/common';

import { AccountOverviewModule } from '@/backend-member/member-modules/member-account/account-overview/account-overview.module';

/** Pure aggregator module for the member-account domain container. */
@Module({
  imports: [AccountOverviewModule],
})
export class MemberAccountModule {}
