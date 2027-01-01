// RESPONSIBILITY: Validates create and update DTO payloads for maintenance tickets with HTML sanitization and Rule 109 minor units (Rules 37, 46, 95, 109).
// FLOW: POST/PATCH /api/v1/manager/maintenance* -> Global ValidationPipe -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  MAINTENANCE_LIMITS,
  MAINTENANCE_PATTERNS,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests.constants';
import {
  MaintenancePriority,
  MaintenanceStatus,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';

const sanitizeText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

const sanitizeOptionalText = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const cleaned = sanitizePlainText(value);
  return cleaned.length === 0 ? undefined : cleaned;
};

const normalizeCurrency = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

/** Request payload for POST /api/v1/manager/maintenance. */
export class CreateMaintenanceTicketDto {
  @ApiProperty({ example: 'Treadmill belt slipping', maxLength: MAINTENANCE_LIMITS.MAX_TITLE_LENGTH })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(MAINTENANCE_LIMITS.MIN_TEXT_LENGTH)
  @MaxLength(MAINTENANCE_LIMITS.MAX_TITLE_LENGTH)
  title!: string;

  @ApiProperty({ example: 'Treadmill 3', maxLength: MAINTENANCE_LIMITS.MAX_EQUIPMENT_LENGTH })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(MAINTENANCE_LIMITS.MIN_TEXT_LENGTH)
  @MaxLength(MAINTENANCE_LIMITS.MAX_EQUIPMENT_LENGTH)
  equipment!: string;

  @ApiProperty({ enum: MaintenancePriority, example: MaintenancePriority.HIGH })
  @IsEnum(MaintenancePriority)
  priority!: MaintenancePriority;

  @ApiPropertyOptional({ example: 'CoolTech Services', maxLength: MAINTENANCE_LIMITS.MAX_VENDOR_LENGTH })
  @Transform(sanitizeOptionalText)
  @IsOptional()
  @IsString()
  @MaxLength(MAINTENANCE_LIMITS.MAX_VENDOR_LENGTH)
  assignedVendor?: string;

  @ApiPropertyOptional({ example: 150000, description: 'Estimated cost in integer minor units (Rule 109).' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAINTENANCE_LIMITS.MAX_COST_MINOR)
  estimatedCostMinor?: number;

  @ApiPropertyOptional({ example: 150000, description: 'Legacy frontend alias carrying integer minor units (CONFIG_DRIFT recorded).' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAINTENANCE_LIMITS.MAX_COST_MINOR)
  estimatedCost?: number;

  @ApiPropertyOptional({ example: 'INR', default: 'INR', description: 'ISO-4217 uppercase 3-letter currency code.' })
  @Transform(normalizeCurrency)
  @IsOptional()
  @Matches(MAINTENANCE_PATTERNS.ISO_CURRENCY)
  currency?: string;
}

/** Request payload for PATCH /api/v1/manager/maintenance/:id. */
export class UpdateMaintenanceTicketDto {
  @ApiPropertyOptional({ maxLength: MAINTENANCE_LIMITS.MAX_TITLE_LENGTH })
  @Transform(sanitizeText)
  @IsOptional()
  @IsString()
  @MinLength(MAINTENANCE_LIMITS.MIN_TEXT_LENGTH)
  @MaxLength(MAINTENANCE_LIMITS.MAX_TITLE_LENGTH)
  title?: string;

  @ApiPropertyOptional({ maxLength: MAINTENANCE_LIMITS.MAX_EQUIPMENT_LENGTH })
  @Transform(sanitizeText)
  @IsOptional()
  @IsString()
  @MinLength(MAINTENANCE_LIMITS.MIN_TEXT_LENGTH)
  @MaxLength(MAINTENANCE_LIMITS.MAX_EQUIPMENT_LENGTH)
  equipment?: string;

  @ApiPropertyOptional({ enum: MaintenancePriority })
  @IsOptional()
  @IsEnum(MaintenancePriority)
  priority?: MaintenancePriority;

  @ApiPropertyOptional({ enum: [MaintenanceStatus.OPEN, MaintenanceStatus.IN_PROGRESS] })
  @IsOptional()
  @IsEnum(MaintenanceStatus)
  status?: MaintenanceStatus;

  @ApiPropertyOptional({ maxLength: MAINTENANCE_LIMITS.MAX_VENDOR_LENGTH })
  @Transform(sanitizeOptionalText)
  @IsOptional()
  @IsString()
  @MaxLength(MAINTENANCE_LIMITS.MAX_VENDOR_LENGTH)
  assignedVendor?: string;

  @ApiPropertyOptional({ description: 'Estimated cost in integer minor units (Rule 109).' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAINTENANCE_LIMITS.MAX_COST_MINOR)
  estimatedCostMinor?: number;

  @ApiPropertyOptional({ description: 'Legacy frontend alias carrying integer minor units.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAINTENANCE_LIMITS.MAX_COST_MINOR)
  estimatedCost?: number;

  @ApiPropertyOptional({ example: 'INR' })
  @Transform(normalizeCurrency)
  @IsOptional()
  @Matches(MAINTENANCE_PATTERNS.ISO_CURRENCY)
  currency?: string;
}
