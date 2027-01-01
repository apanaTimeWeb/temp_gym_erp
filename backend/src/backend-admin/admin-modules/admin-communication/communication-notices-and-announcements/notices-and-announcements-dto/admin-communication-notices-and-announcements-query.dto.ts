// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/announcements (Rules 12, 46, 95).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { ANNOUNCEMENTS_LIMITS } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-constants/admin-communication-notices-and-announcements.constants';

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function upperOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase() : value;
}

/** Query DTO supporting `branchId` (and legacy branch UUID alias `gymId` scoped inside JWT tenant). */
export class AdminAnnouncementsQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1, maximum: ANNOUNCEMENTS_LIMITS.MAX_PAGE })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(ANNOUNCEMENTS_LIMITS.MAX_PAGE)
  page: number = ANNOUNCEMENTS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: ANNOUNCEMENTS_LIMITS.MAX_LIMIT })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(ANNOUNCEMENTS_LIMITS.MAX_LIMIT)
  limit: number = ANNOUNCEMENTS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ maxLength: ANNOUNCEMENTS_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(ANNOUNCEMENTS_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ example: 'ACTIVE', description: 'ALL | ACTIVE | SCHEDULED | EXPIRED | DRAFT' })
  @IsOptional() @Transform(upperOpt) @IsString()
  status?: string;

  @ApiPropertyOptional({ example: 'HIGH', description: 'ALL | HIGH | MEDIUM | LOW' })
  @IsOptional() @Transform(upperOpt) @IsString()
  priority?: string;

  @ApiPropertyOptional({ description: 'Optional target branch UUID filter (or ALL).' })
  @IsOptional() @Transform(trimOpt) @IsString()
  branchId?: string;

  @ApiPropertyOptional({ description: 'Legacy alias for branchId UUID filter (never overrides JWT gymId).' })
  @IsOptional() @Transform(trimOpt) @IsString()
  gymId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json', description: 'Optional response format projection.' })
  @IsOptional() @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value)) @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
