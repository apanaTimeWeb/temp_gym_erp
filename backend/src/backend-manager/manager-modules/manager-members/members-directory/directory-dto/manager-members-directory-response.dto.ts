// RESPONSIBILITY: OpenAPI/Swagger response DTOs for manager members-directory endpoints (Rule 116).
// FLOW: Controllers -> @ApiResponse({ type }) -> Swagger specification.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Serialized member summary DTO. */
export class ManagerMemberResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  phone!: string;

  @ApiProperty()
  status!: string;

  @ApiProperty({ description: 'Integer minor units' })
  paidAmount!: number;

  @ApiProperty({ description: 'Integer minor units' })
  pendingAmount!: number;

  @ApiPropertyOptional()
  planId?: string;
}

/** Serialized members list envelope data. */
export class ManagerMembersListResponseDto {
  @ApiProperty({ type: [ManagerMemberResponseDto] })
  members!: ManagerMemberResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;
}

/** Serialized member stats payload. */
export class ManagerMemberStatsResponseDto {
  @ApiProperty()
  total!: number;

  @ApiProperty()
  active!: number;

  @ApiProperty()
  pending!: number;

  @ApiProperty()
  expired!: number;

  @ApiProperty()
  blacklisted!: number;
}
