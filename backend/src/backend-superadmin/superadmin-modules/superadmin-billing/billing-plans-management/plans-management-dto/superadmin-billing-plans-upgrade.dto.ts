// RESPONSIBILITY: Validates query/decision DTOs for Superadmin SaaS plan upgrade requests (Rules 12, 37, 46, 95).
// FLOW: HTTP Query/Body -> ValidationPipe -> UpgradeRequest DTOs -> Query/Command Controllers.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

const trimOptional = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
};

/** Validated query parameters for listing tenant SaaS plan upgrade requests. */
export class SuperadminUpgradeRequestsQueryDto {
  @ApiPropertyOptional({
    enum: ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'],
    default: 'PENDING',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim().length > 0 ? value.trim().toUpperCase() : undefined,
  )
  @IsIn(['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'])
  status?: 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' = 'PENDING';
}

/** Optional decision note when approving a tenant SaaS plan upgrade request. */
export class SuperadminUpgradeApproveDto {
  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @Transform(trimOptional)
  @IsString()
  @MaxLength(500)
  note?: string;
}

/** Required reason note when rejecting a tenant SaaS plan upgrade request. */
export class SuperadminUpgradeRejectDto {
  @ApiProperty({ minLength: 3, maxLength: 500, description: 'Clear reason explaining why the upgrade request was rejected.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  note!: string;
}
