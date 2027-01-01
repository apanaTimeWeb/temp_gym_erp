// RESPONSIBILITY: Swagger OpenAPI response DTO for GET /api/v1/admin/subscriptions/fetchPlans (Rules 67, 82A, 109).
// FLOW: QueryController @ApiResponse -> OpenAPI docs.

import { ApiProperty } from '@nestjs/swagger';

export class SaasPlanResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'GROWTH' }) code!: string;
  @ApiProperty({ example: 'Growth Plan' }) name!: string;
  @ApiProperty({ enum: ['STARTER', 'GROWTH', 'PRO', 'ENTERPRISE'] }) tier!: string;
  @ApiProperty({ description: 'Integer minor units (Rule 109)' }) monthlyPrice!: number;
  @ApiProperty({ example: '499900' }) monthlyPriceMinor!: string;
  @ApiProperty({ description: 'Integer minor units (Rule 109)' }) annualPrice!: number;
  @ApiProperty({ example: '4999000' }) annualPriceMinor!: string;
  @ApiProperty({ example: '0' }) setupFeeMinor!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ enum: ['MONTHLY', 'ANNUAL'] }) billingCycle!: string;
  @ApiProperty() gymLimit!: number;
  @ApiProperty() memberLimit!: number;
  @ApiProperty() staffLimit!: number;
  @ApiProperty() storageGb!: number;
  @ApiProperty({ type: [String] }) features!: string[];
  @ApiProperty() isPopular!: boolean;
  @ApiProperty() isCurrent!: boolean;
}
