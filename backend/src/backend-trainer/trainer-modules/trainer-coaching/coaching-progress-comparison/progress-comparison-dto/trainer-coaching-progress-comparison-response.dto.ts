// RESPONSIBILITY: OpenAPI/Swagger response DTOs for progress comparison endpoints (Rules 82A, 116).
// FLOW: QueryController @ApiResponse -> Swagger metadata generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Assigned member selector option schema. */
export class ComparisonMemberResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
}

/** Side-by-side comparison snapshot response schema. */
export class ComparisonSnapshotResponseDto {
  @ApiProperty() memberId!: string;
  @ApiProperty() memberName!: string;
  @ApiPropertyOptional({ nullable: true }) latestWeightKg!: number | null;
  @ApiPropertyOptional({ nullable: true }) latestBmi!: number | null;
  @ApiPropertyOptional({ nullable: true }) latestBodyFatPercent!: number | null;
  @ApiPropertyOptional({ nullable: true }) latestMuscleMassKg!: number | null;
  @ApiPropertyOptional({ nullable: true }) weightChangeKg!: number | null;
  @ApiPropertyOptional({ nullable: true }) bodyFatChange!: number | null;
  @ApiPropertyOptional({ nullable: true }) muscleMassChange!: number | null;
  @ApiProperty() totalEntries!: number;
  @ApiProperty({ enum: ['improving', 'plateau', 'declining', 'insufficient'] }) trend!: string;
}
