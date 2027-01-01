// RESPONSIBILITY: Swagger OpenAPI response DTO for finance-plan-revenue-analytics (Rules 67, 82A, 109).
// FLOW: QueryController @ApiResponse -> OpenAPI schema.

import { ApiProperty } from '@nestjs/swagger';

export class PlanRevenueRecordResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() planName!: string;
  @ApiProperty({ enum: ['BRONZE', 'SILVER', 'GOLD'] }) tier!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() totalRevenue!: number;
  @ApiProperty() totalRevenueMinor!: string;
  @ApiProperty() activeSubscriptions!: number;
  @ApiProperty() newSignups!: number;
  @ApiProperty() renewalRate!: number;
}
