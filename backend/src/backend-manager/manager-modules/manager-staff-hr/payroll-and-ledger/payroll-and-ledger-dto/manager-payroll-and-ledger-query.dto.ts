// RESPONSIBILITY: Validated query DTOs for payroll-and-ledger GET routes (Rules 10, 67, 82A).
// FLOW: ValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  PAYROLL_LEDGER_LIMITS,
  PAYROLL_LEDGER_PATTERNS,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';

/** Query DTO for GET /api/v1/manager/hr/payrolls. */
export class ListPayrollsQueryDto {
  @ApiPropertyOptional({ maxLength: PAYROLL_LEDGER_LIMITS.MAX_SEARCH_LEN })
  @IsOptional()
  @IsString()
  @MaxLength(PAYROLL_LEDGER_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ example: '2026-12' })
  @IsOptional()
  @IsString()
  @Matches(PAYROLL_LEDGER_PATTERNS.MONTH)
  month?: string;

  @ApiPropertyOptional({ enum: ['PENDING', 'PARTIAL', 'PAID', 'ALL'] })
  @IsOptional()
  @IsString()
  @MaxLength(24)
  status?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  staffId?: string;

  @ApiPropertyOptional({ default: PAYROLL_LEDGER_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: PAYROLL_LEDGER_LIMITS.DEFAULT_LIMIT, maximum: PAYROLL_LEDGER_LIMITS.MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAYROLL_LEDGER_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Format selector query DTO for detail/summary/ledger GET routes. */
export class PayrollFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
