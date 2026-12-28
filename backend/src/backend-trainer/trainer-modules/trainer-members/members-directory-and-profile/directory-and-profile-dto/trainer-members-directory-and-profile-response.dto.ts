// RESPONSIBILITY: OpenAPI response DTO descriptors matching FE Zod envelope schemas 1:1 (Rules 12, 28, 82, 94, 116).
// FLOW: Swagger/OpenAPI metadata & controller response contracts.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Summary item descriptor for trainer member list and detail responses. */
export class TrainerMemberResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() email!: string;
  @ApiProperty() phone!: string;
  @ApiProperty() gender!: string;
  @ApiPropertyOptional() address?: string;
  @ApiProperty() branch!: string;
  @ApiProperty() planId!: string;
  @ApiProperty() billingCycle!: string;
  @ApiProperty() status!: string;
  @ApiProperty() joinDate!: string;
  @ApiProperty() expiryDate!: string;
  @ApiProperty() createdAt!: string;
  @ApiProperty() isPT!: boolean;
  @ApiPropertyOptional() membershipNumber?: string;
  @ApiPropertyOptional() isBlacklisted?: boolean;
}

/** Envelope for GET /api/v1/trainer/trainer_members/stats. */
export class TrainerMembersStatsResponseDto {
  @ApiProperty() total!: number;
  @ApiProperty() active!: number;
  @ApiProperty() pending!: number;
  @ApiProperty() expired!: number;
}

/** Envelope for GET /api/v1/trainer/trainer_members/broadcast. */
export class TrainerBroadcastSummaryResponseDto {
  @ApiProperty() totalCount!: number;
  @ApiProperty() ptCount!: number;
  @ApiProperty() attentionCount!: number;
}

/** Envelope for POST /api/v1/trainer/trainer_members/broadcast. */
export class TrainerBroadcastSendResponseDto {
  @ApiProperty() recipientCount!: number;
  @ApiProperty() audience!: string;
  @ApiProperty() channel!: string;
  @ApiProperty() sentAt!: string;
}

/** Envelope for GET /api/v1/trainer/trainer_members/:id/attendance items. */
export class TrainerMemberAttendanceDayDto {
  @ApiProperty() day!: number;
  @ApiProperty() status!: string;
}

/** Envelope for GET /api/v1/trainer/trainer_members/:id/progress items. */
export class TrainerMemberProgressEntryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) memberId!: string;
  @ApiProperty() date!: string;
  @ApiProperty() weightKg!: number;
  @ApiPropertyOptional({ nullable: true }) bodyFatPercent?: number | null;
}

/** Envelope wrapper descriptor for list responses. */
export class TrainerMembersListEnvelopeDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty() message!: string;
  @ApiProperty({ type: [TrainerMemberResponseDto] }) data!: Record<string, unknown>;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}
