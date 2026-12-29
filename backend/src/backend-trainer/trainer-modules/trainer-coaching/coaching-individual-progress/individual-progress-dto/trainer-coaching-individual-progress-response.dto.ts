// RESPONSIBILITY: OpenAPI/Swagger response DTO classes matching canonical ApiSuccess<T> shapes for individual progress (Rules 82A, 116).
// FLOW: Controllers @ApiResponse -> Swagger metadata generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Assigned member option schema. */
export class ProgressMemberBasicResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
}

/** Single progress entry schema. */
export class ProgressEntryResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() memberId!: string;
  @ApiProperty() date!: string;
  @ApiProperty() weightKg!: number;
  @ApiProperty() heightCm!: number;
  @ApiProperty() bmi!: number;
  @ApiPropertyOptional({ nullable: true }) bodyFatPercent?: number | null;
  @ApiPropertyOptional({ nullable: true }) muscleMassKg?: number | null;
  @ApiPropertyOptional({ nullable: true }) chestCm?: number | null;
  @ApiPropertyOptional({ nullable: true }) waistCm?: number | null;
  @ApiPropertyOptional({ nullable: true }) hipCm?: number | null;
  @ApiPropertyOptional({ nullable: true }) notes?: string | null;
  @ApiProperty() recordedBy!: string;
}

/** Progress delete null envelope matching FE Zod z.null(). */
export class ProgressDeleteEnvelopeDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: 'object', additionalProperties: false, nullable: true, example: null }) data!: null;
  @ApiProperty() requestId!: string;
}
