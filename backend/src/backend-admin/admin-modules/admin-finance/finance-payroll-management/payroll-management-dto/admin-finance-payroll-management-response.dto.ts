// RESPONSIBILITY: Safe OpenAPI/Swagger response DTO schemas for finance-payroll-management (Rules 12, 82A, 109, 116).
// FLOW: Controllers declare @ApiResponse({ type }) -> accurate OpenAPI contract without raw entity leaks.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  PayrollPaymentMode,
  PayrollStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/payroll.entity';

import type {
  PayrollsListData,
  PayrollWire,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-types/admin-finance-payroll-management.types';

export class PayrollStaffSummaryDto {
  @ApiProperty() name!: string;
  @ApiProperty() role!: string;
}

export class PayrollResponseDto implements PayrollWire {
  @ApiProperty() id!: string;
  @ApiProperty() staffId!: string;
  @ApiProperty() branchId!: string;
  @ApiProperty({ example: '2026-12' }) month!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() totalMinor!: number;
  @ApiProperty() paidAmount!: number;
  @ApiProperty() paidMinor!: number;
  @ApiProperty() pendingAmount!: number;
  @ApiProperty() pendingMinor!: number;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ enum: PayrollStatus }) status!: PayrollStatus;
  @ApiProperty({ nullable: true }) paidAt!: string | null;
  @ApiProperty({ enum: PayrollPaymentMode, nullable: true }) paymentMode!: PayrollPaymentMode | null;
  @ApiProperty({ nullable: true }) notes!: string | null;
  @ApiProperty({ nullable: true }) referenceCode!: string | null;
  @ApiPropertyOptional({ type: PayrollStaffSummaryDto }) staff?: PayrollStaffSummaryDto;
}

export class PayrollsListDataResponseDto implements PayrollsListData {
  @ApiProperty({ type: [PayrollResponseDto] }) payrolls!: PayrollResponseDto[];
  @ApiProperty() total!: number;
}
