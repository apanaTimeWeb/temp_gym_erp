// RESPONSIBILITY: Validates POST /api/v1/manager/expenses and PATCH /:id payloads (Rules 37, 46, 109, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  MANAGER_EXPENSE_BOUNDS,
  MANAGER_EXPENSE_FE_PAYMENT_MODES,
  type ManagerExpenseFePaymentMode,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-constants/manager-expense-register-and-reporting.constants';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const sanitizeAndTrim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value).trim() : value;

const trimEmptyToNull = ({ value }: { value: unknown }): unknown => {
  if (value === null) return null;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

/** Create DTO enforcing integer minor-unit money, calendar date, and DB column length parity. */
export class CreateManagerExpenseDto {
  @ApiProperty({ minLength: MANAGER_EXPENSE_BOUNDS.TITLE_MIN, maxLength: MANAGER_EXPENSE_BOUNDS.TITLE_MAX })
  @Transform(sanitizeAndTrim)
  @IsString()
  @MinLength(MANAGER_EXPENSE_BOUNDS.TITLE_MIN)
  @MaxLength(MANAGER_EXPENSE_BOUNDS.TITLE_MAX)
  title!: string;

  @ApiProperty({ minLength: MANAGER_EXPENSE_BOUNDS.CATEGORY_MIN, maxLength: MANAGER_EXPENSE_BOUNDS.CATEGORY_MAX })
  @Transform(sanitizeAndTrim)
  @IsString()
  @MinLength(MANAGER_EXPENSE_BOUNDS.CATEGORY_MIN)
  @MaxLength(MANAGER_EXPENSE_BOUNDS.CATEGORY_MAX)
  category!: string;

  @ApiProperty({ description: 'Expense amount in integer minor units (e.g. paise)', minimum: 1 })
  @IsInt()
  @Min(MANAGER_EXPENSE_BOUNDS.AMOUNT_MIN_MINOR)
  @Max(MANAGER_EXPENSE_BOUNDS.AMOUNT_MAX_MINOR)
  amount!: number;

  @ApiProperty({ example: '2026-12-26', description: 'Civil calendar date YYYY-MM-DD' })
  @Transform(trimString)
  @Matches(DATE_ONLY_REGEX)
  date!: string;

  @ApiProperty({ enum: ['PAID', 'PENDING'] })
  @IsIn(['PAID', 'PENDING'])
  status!: 'PAID' | 'PENDING';

  @ApiPropertyOptional({ maxLength: MANAGER_EXPENSE_BOUNDS.REFERENCE_MAX, nullable: true })
  @Transform(trimEmptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_EXPENSE_BOUNDS.REFERENCE_MAX)
  referenceNo?: string | null;

  @ApiPropertyOptional({ maxLength: MANAGER_EXPENSE_BOUNDS.NOTES_MAX, nullable: true })
  @Transform(trimEmptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_EXPENSE_BOUNDS.NOTES_MAX)
  notes?: string | null;

  @ApiPropertyOptional({ maxLength: MANAGER_EXPENSE_BOUNDS.RECEIPT_URL_MAX, nullable: true })
  @Transform(trimEmptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_EXPENSE_BOUNDS.RECEIPT_URL_MAX)
  receiptUrl?: string | null;

  @ApiPropertyOptional({ maxLength: MANAGER_EXPENSE_BOUNDS.VENDOR_MAX, nullable: true })
  @Transform(trimEmptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_EXPENSE_BOUNDS.VENDOR_MAX)
  vendorName?: string | null;

  @ApiPropertyOptional({ enum: MANAGER_EXPENSE_FE_PAYMENT_MODES, nullable: true })
  @IsOptional()
  @IsIn(MANAGER_EXPENSE_FE_PAYMENT_MODES)
  paymentMode?: ManagerExpenseFePaymentMode | null;

  @ApiPropertyOptional({ description: 'Tax amount in integer minor units', minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(MANAGER_EXPENSE_BOUNDS.TAX_MIN_MINOR)
  @Max(MANAGER_EXPENSE_BOUNDS.AMOUNT_MAX_MINOR)
  taxAmount?: number;
}

/** Partial update DTO inheriting all CreateManagerExpenseDto validation rules. */
export class UpdateManagerExpenseDto extends PartialType(CreateManagerExpenseDto) {}
