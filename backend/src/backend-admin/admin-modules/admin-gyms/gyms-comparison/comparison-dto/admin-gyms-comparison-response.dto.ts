// RESPONSIBILITY: Swagger/OpenAPI response DTO classes for GET /api/v1/admin/gyms/comparison (Rules 67, 82A, 109, 118).
// FLOW: OpenAPI metadata & contract docs.

import { ApiProperty } from '@nestjs/swagger';

export class ComparisonBranchDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() branchCode!: string;
  @ApiProperty() location!: string;
  @ApiProperty({ enum: ['ACTIVE', 'INACTIVE'] }) status!: 'ACTIVE' | 'INACTIVE';
  @ApiProperty() revenue!: number;
  @ApiProperty() revenueMinor!: string;
  @ApiProperty() expenses!: number;
  @ApiProperty() expensesMinor!: string;
  @ApiProperty() approvedExpensesMinor!: string;
  @ApiProperty() paidPayrollMinor!: string;
  @ApiProperty() netProfit!: number;
  @ApiProperty() netProfitMinor!: string;
  @ApiProperty() studentsCount!: number;
  @ApiProperty() staffCount!: number;
  @ApiProperty({ description: 'Honest 0 when no equipment table exists in TENANT_DB' }) equipmentCount!: number;
  @ApiProperty({ example: false }) equipmentCountAvailable!: boolean;
  @ApiProperty() currentOccupancy!: number;
  @ApiProperty() maxCapacity!: number;
  @ApiProperty({ nullable: true }) openingTime!: string | null;
  @ApiProperty({ nullable: true }) closingTime!: string | null;
  @ApiProperty({ example: 'INR' }) currencyCode!: string;
}

export class GymsComparisonResponseDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty() message!: string;
  @ApiProperty({ type: [ComparisonBranchDto] }) data!: ComparisonBranchDto[];
  @ApiProperty() requestId!: string;
}
