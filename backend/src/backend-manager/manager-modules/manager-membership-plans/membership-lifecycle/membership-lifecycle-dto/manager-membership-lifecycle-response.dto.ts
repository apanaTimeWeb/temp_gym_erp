// RESPONSIBILITY: OpenAPI/Swagger response DTO schemas for membership-lifecycle endpoints (Rules 12, 109, 116).
// FLOW: Controllers @ApiResponse({ type: ... }) -> Swagger schema generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Swagger schema for a membership plan wire record. */
export class PlanResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'Gold Monthly' }) name!: string;
  @ApiProperty({ example: 'GOLD' }) tier!: string;
  @ApiProperty({ example: 300000 }) price1Month!: number;
  @ApiProperty({ example: 800000 }) price3Month!: number;
  @ApiProperty({ example: 1500000 }) price6Month!: number;
  @ApiProperty({ example: 2800000 }) price12Month!: number;
  @ApiPropertyOptional({ example: 0 }) priceCustom?: number;
  @ApiPropertyOptional({ example: 50000 }) joiningFee?: number;
  @ApiPropertyOptional({ example: 18 }) taxRate?: number;
  @ApiPropertyOptional({ example: 4 }) ptSessionsIncluded?: number;
  @ApiProperty({ example: true }) freezeAllowed!: boolean;
  @ApiProperty({ type: [String] }) features!: string[];
  @ApiProperty({ example: true }) isActive!: boolean;
  @ApiProperty({ example: 'INR' }) currency!: string;
}

/** Swagger schema for paginated plan list wrapper `{ plans, total }`. */
export class PlanListDataResponseDto {
  @ApiProperty({ type: [PlanResponseDto] }) plans!: PlanResponseDto[];
  @ApiProperty({ example: 3 }) total!: number;
}

/** Swagger schema for plan delete response `{ id }`. */
export class PlanDeleteResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
}

/** Swagger schema for change request submission response. */
export class ChangeRequestResponseDto {
  @ApiProperty({ format: 'uuid' }) requestId!: string;
  @ApiProperty({ example: 'PENDING' }) status!: 'PENDING';
}

/** Swagger schema for membership overview member option row. */
export class MembershipMemberOptionResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'Rahul Sharma' }) name!: string;
  @ApiProperty({ example: '+919876543210' }) phone!: string;
  @ApiProperty({ example: 'ACTIVE' }) status!: string;
  @ApiProperty({ example: 'Gold Monthly' }) planName!: string;
  @ApiProperty({ example: 'uuid' }) planId!: string;
  @ApiProperty({ example: '2027-01-26' }) expiryDate!: string;
}

/** Swagger schema for GET /api/v1/manager/plans/membership-overview. */
export class MembershipOverviewResponseDto {
  @ApiProperty({ type: [MembershipMemberOptionResponseDto] })
  memberOptions!: MembershipMemberOptionResponseDto[];

  @ApiProperty({ type: [MembershipMemberOptionResponseDto] })
  renewalCandidates!: MembershipMemberOptionResponseDto[];
}
