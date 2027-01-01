// RESPONSIBILITY: OpenAPI/Swagger response DTO classes matching FE TrainerScheduleScheduleResponseSchema (Rules 82A, 116).
// FLOW: Controllers @ApiResponse -> Swagger metadata generation.

import { ApiProperty } from '@nestjs/swagger';

/** Weekday slot response schema. */
export class WeeklyAvailabilitySlotResponseDto {
  @ApiProperty() day!: string;
  @ApiProperty() isAvailable!: boolean;
  @ApiProperty() startTime!: string;
  @ApiProperty() endTime!: string;
}

/** Schedule response schema combining 7-day availability and active leaves. */
export class TrainerScheduleResponseDto {
  @ApiProperty({ type: [WeeklyAvailabilitySlotResponseDto] }) availability!: WeeklyAvailabilitySlotResponseDto[];
  @ApiProperty({ type: [Object] }) leaves!: unknown[];
}
