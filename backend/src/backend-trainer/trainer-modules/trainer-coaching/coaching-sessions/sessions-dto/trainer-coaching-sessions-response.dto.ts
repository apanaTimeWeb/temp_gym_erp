// RESPONSIBILITY: OpenAPI/Swagger response DTO classes matching canonical ApiSuccess<T> shapes for coaching sessions (Rules 82A, 116).
// FLOW: Controllers @ApiResponse -> Swagger metadata generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Session member option schema. */
export class TrainerSessionMemberResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiPropertyOptional() phone?: string;
  @ApiPropertyOptional() remainingSessions?: number;
  @ApiPropertyOptional() totalSessions?: number;
  @ApiPropertyOptional() isPtExhausted?: boolean;
}

/** Single coaching session schema. */
export class TrainerSessionResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() type!: string;
  @ApiProperty() time!: string;
  @ApiProperty() sessionDate!: string;
  @ApiProperty() duration!: string;
  @ApiProperty() status!: string;
  @ApiProperty() attendees!: number;
  @ApiPropertyOptional() member?: string;
  @ApiProperty() isOnline!: boolean;
  @ApiPropertyOptional() trainerNotes?: string;
}

/** Canonical null-data envelope matching FE Zod z.null(). */
export class TrainerSessionNullEnvelopeDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: 'object', additionalProperties: false, nullable: true, example: null }) data!: null;
  @ApiProperty() requestId!: string;
}
