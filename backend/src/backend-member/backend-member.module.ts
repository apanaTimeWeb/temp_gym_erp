// RESPONSIBILITY: Root role container module composing member-modules (Rules 0A, 2).
// FLOW: AppModule imports BackendMemberModule -> mounts self-service Member Portal endpoints (/api/v1/member/*).

import { Module } from '@nestjs/common';

import { MemberAccountModule } from '@/backend-member/member-modules/member-account/member-account.module';

/** Role container module for backend-member. */
@Module({
  imports: [MemberAccountModule],
})
export class BackendMemberModule {}
