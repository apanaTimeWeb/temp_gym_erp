// RESPONSIBILITY: Swagger/OpenAPI response schemas matching FE ManagerProfileAndSecurityData 1:1 (Rule 116).
// FLOW: Controllers -> @ApiResponse({ type }) -> OpenAPI spec.

import { ApiProperty } from '@nestjs/swagger';

import { UserRole } from '@/core/constants/auth.roles.constants';

/** Serialized manager profile response data shape. */
export class ManagerProfileDataResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Vikram Singh' })
  name!: string;

  @ApiProperty({ example: 'vikram.manager@gym.com' })
  email!: string;

  @ApiProperty({ example: '+919876543210' })
  phone!: string;

  @ApiProperty({ enum: UserRole, example: UserRole.MANAGER })
  role!: UserRole;

  @ApiProperty({ example: 'Koregaon Park Branch' })
  branchName!: string;

  @ApiProperty({ example: '2023-01-15T10:00:00.000Z' })
  joinedAt!: string;

  @ApiProperty({ example: 'V' })
  avatarInitial!: string;
}

/** Envelope schema for GET/PATCH /api/v1/manager/profile. */
export class ManagerProfileEnvelopeResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 'Profile fetched successfully.' })
  message!: string;

  @ApiProperty({ type: ManagerProfileDataResponseDto })
  data!: ManagerProfileDataResponseDto;

  @ApiProperty({ format: 'uuid' })
  requestId!: string;
}

/** Envelope schema for PATCH /api/v1/manager/profile/password. */
export class ManagerPasswordUpdateEnvelopeResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 'Password updated successfully.' })
  message!: string;

  @ApiProperty({ example: { updated: true, revokedOtherSessions: 2 } })
  data!: { updated: boolean; revokedOtherSessions: number };

  @ApiProperty({ format: 'uuid' })
  requestId!: string;
}
