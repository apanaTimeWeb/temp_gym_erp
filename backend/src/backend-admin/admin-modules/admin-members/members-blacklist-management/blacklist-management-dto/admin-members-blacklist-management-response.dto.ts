// RESPONSIBILITY: OpenAPI/Swagger response DTO schemas for blacklist endpoints (Rules 12, 82A, 95, 116).
// FLOW: Controllers declare @ApiResponse({ type }) -> accurate OpenAPI contract without raw entity leaks.

import { ApiProperty } from '@nestjs/swagger';

import {
  BlacklistScope,
  type BlacklistHistoryRecord,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';

import type {
  BlacklistedMemberWire,
  BlacklistKpiWire,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-types/admin-members-blacklist-management.types';

/** Swagger schema for one history entry. */
export class BlacklistHistoryEntryResponseDto implements BlacklistHistoryRecord {
  @ApiProperty() action!: string;
  @ApiProperty() actor!: string;
  @ApiProperty() timestamp!: string;
  @ApiProperty() note!: string;
}

/** Swagger schema for a single blacklist entry (phone/email masked). */
export class BlacklistedMemberResponseDto implements BlacklistedMemberWire {
  @ApiProperty() id!: string;
  @ApiProperty() memberId!: string;
  @ApiProperty() memberCode!: string;
  @ApiProperty() memberName!: string;
  @ApiProperty({ description: 'Always masked (XX****XXXX).' }) memberPhone!: string;
  @ApiProperty({ description: 'Always masked (x***@domain).' }) memberEmail!: string;
  @ApiProperty() reason!: string;
  @ApiProperty() blacklistedBy!: string;
  @ApiProperty({ example: '2026-12-23' }) blacklistedAt!: string;
  @ApiProperty({ enum: BlacklistScope }) scope!: BlacklistScope;
  @ApiProperty({ type: [String] }) assignedGyms!: string[];
  @ApiProperty({ type: [String] }) assignedGymNames!: string[];
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ nullable: true }) liftedAt!: string | null;
  @ApiProperty({ type: [BlacklistHistoryEntryResponseDto] }) history!: BlacklistHistoryRecord[];
}

/** Swagger schema for `GET /api/v1/admin/blacklist/kpis`. */
export class BlacklistKpiResponseDto implements BlacklistKpiWire {
  @ApiProperty() totalBlacklisted!: number;
  @ApiProperty() globalBans!: number;
  @ApiProperty() gymSpecificBans!: number;
  @ApiProperty() addedThisMonth!: number;
}
