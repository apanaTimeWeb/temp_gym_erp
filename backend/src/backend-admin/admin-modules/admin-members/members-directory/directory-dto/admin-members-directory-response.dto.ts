// RESPONSIBILITY: OpenAPI/Swagger response DTO schemas for members-directory read-only endpoints (Rules 12, 82A, 109, 116).
// FLOW: Controllers declare @ApiResponse({ type }) -> accurate OpenAPI contract without raw entity leaks.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { MemberStatus } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/member.entity';

import type {
  AdminMembersSummaryWire,
  AdminMemberWire,
  MemberEmergencyContactWire,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types';

/** Emergency contact Swagger schema returned only in detail view. */
export class MemberEmergencyContactResponseDto implements MemberEmergencyContactWire {
  @ApiProperty() name!: string;
  @ApiProperty() phone!: string;
}

/** Swagger schema for a single member directory record (list masked / detail full-contact, Aadhaar always masked). */
export class AdminMemberResponseDto implements AdminMemberWire {
  @ApiProperty() id!: string;
  @ApiProperty() memberCode!: string;
  @ApiProperty() name!: string;
  @ApiProperty() email!: string;
  @ApiProperty() phone!: string;
  @ApiProperty() branchId!: string;
  @ApiProperty() branchName!: string;
  @ApiProperty() planName!: string;
  @ApiProperty({ enum: MemberStatus }) status!: MemberStatus;
  @ApiProperty({ example: '2026-01-15' }) joinDate!: string;
  @ApiProperty({ example: '2027-01-15' }) expiryDate!: string;
  @ApiProperty({ description: 'Authoritative cached due snapshot in integer minor units (Rule 109).' })
  pendingAmountMinor!: number;
  @ApiProperty({ description: 'Alias of pendingAmountMinor for current frontend schema parity.' })
  pendingAmount!: number;
  @ApiProperty({ example: 'INR', description: 'ISO-4217 currency code (Rule 109).' })
  currency!: string;
  @ApiProperty({ example: 'MALE' }) gender!: string;
  @ApiPropertyOptional() referralSource?: string;
  @ApiPropertyOptional() photo?: string;
  @ApiPropertyOptional() lastCheckIn?: string;
  @ApiPropertyOptional() totalVisits?: number;
  @ApiPropertyOptional() dateOfBirth?: string;
  @ApiPropertyOptional() address?: string;
  @ApiPropertyOptional() bloodGroup?: string;
  @ApiPropertyOptional({ description: 'Always masked (••••XXXX).' }) aadhaar?: string;
  @ApiPropertyOptional() assignedTrainerName?: string;
  @ApiPropertyOptional() isPT?: boolean;
  @ApiPropertyOptional() medicalHistory?: string;
  @ApiPropertyOptional({ type: MemberEmergencyContactResponseDto })
  emergencyContact?: MemberEmergencyContactResponseDto;
  @ApiPropertyOptional() isBlacklisted?: boolean;
  @ApiPropertyOptional() blacklistReason?: string;
}

/** Swagger schema for `GET /api/v1/admin/members/summary`. */
export class AdminMembersSummaryResponseDto implements AdminMembersSummaryWire {
  @ApiProperty() totalMembers!: number;
  @ApiProperty() activeMembers!: number;
  @ApiProperty() expiredMembers!: number;
  @ApiProperty() pendingMembers!: number;
  @ApiProperty() expiringThisWeek!: number;
  @ApiProperty() expiringThisMonth!: number;
  @ApiProperty({ description: 'Total outstanding dues in integer minor units (Rule 109).' })
  totalOutstandingMinor!: number;
  @ApiProperty({ description: 'Alias of totalOutstandingMinor for current frontend schema parity.' })
  totalOutstanding!: number;
  @ApiProperty({ example: 'INR', description: 'ISO-4217 currency code (Rule 109).' })
  currency!: string;
  @ApiProperty({ description: 'True when members span multiple currencies (preventing silent mixed-currency sums).' })
  hasMixedCurrencies!: boolean;
  @ApiProperty() newThisMonth!: number;
}
