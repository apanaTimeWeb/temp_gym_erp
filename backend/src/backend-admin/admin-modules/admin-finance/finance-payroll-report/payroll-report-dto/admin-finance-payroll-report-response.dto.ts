// RESPONSIBILITY: Swagger OpenAPI response DTOs for finance-payroll-report (Rules 67, 82A, 109).
// FLOW: QueryController @ApiResponse -> OpenAPI schema.

import { ApiProperty } from '@nestjs/swagger';

export class PayrollSummaryRowResponseDto {
  @ApiProperty({ format: 'uuid' }) gymId!: string;
  @ApiProperty() gymName!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() totalStaff!: number;
  @ApiProperty() totalPayroll!: number;
  @ApiProperty() totalPayrollMinor!: string;
  @ApiProperty() paid!: number;
  @ApiProperty() paidMinor!: string;
  @ApiProperty() pending!: number;
  @ApiProperty() pendingMinor!: string;
  @ApiProperty() advances!: number;
  @ApiProperty() advancesMinor!: string;
}

export class PayrollReportResponseDto {
  @ApiProperty({ type: [PayrollSummaryRowResponseDto] })
  payrollSummary!: PayrollSummaryRowResponseDto[];
}

export class PayrollBranchRefResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() code!: string;
}
