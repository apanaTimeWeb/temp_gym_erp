// RESPONSIBILITY: Swagger/OpenAPI response DTOs for payroll-and-ledger endpoints (Rules 67, 82A, 109).
// FLOW: Query/Command Controllers -> document canonical integer minor-unit payloads.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PayrollRecordResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  staffId!: string;

  @ApiProperty({ example: '2026-12' })
  month!: string;

  @ApiProperty({ example: 2500000 })
  amount!: number;

  @ApiProperty({ example: 2500000 })
  netPayable!: number;

  @ApiProperty({ example: 0 })
  paidAmount!: number;

  @ApiProperty({ example: 2500000 })
  pendingAmount!: number;

  @ApiProperty({ example: 'PENDING' })
  status!: string;

  @ApiPropertyOptional()
  paidAt?: string;

  @ApiPropertyOptional()
  notes?: string;

  @ApiProperty({ example: { tds: 0, pf: 0, esi: 0, other: 0 } })
  deductions!: { tds: number; pf: number; esi: number; other: number };
}

export class PayrollListResponseDto {
  @ApiProperty({ type: [PayrollRecordResponseDto] })
  payrolls!: PayrollRecordResponseDto[];

  @ApiProperty({ example: 12 })
  total!: number;
}

export class HrSummaryResponseDto {
  @ApiProperty({ example: 15000000 })
  totalSalaryThisMonth!: number;

  @ApiProperty({ example: 10000000 })
  totalSalaryPaid!: number;

  @ApiProperty({ example: 5000000 })
  totalSalaryDue!: number;

  @ApiProperty({ example: 2000000 })
  totalAdvanceGiven!: number;

  @ApiProperty({ example: 2 })
  pendingPaymentsCount!: number;

  @ApiProperty({ example: 10 })
  totalStaff!: number;

  @ApiProperty({ example: 9 })
  activeStaff!: number;

  @ApiProperty({ example: 10 })
  totalPayrollThisMonth!: number;

  @ApiProperty({ example: 8 })
  paidCount!: number;
}

export class LedgerAdvanceResponseDto {
  @ApiProperty({ example: 500000 })
  advanceAmount!: number;
}

export class LedgerPayDueResponseDto {
  @ApiProperty({ example: 500000 })
  paidAmount!: number;
}
