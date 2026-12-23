// RESPONSIBILITY: Validates GET /api/v1/superadmin/gyms pagination, filter, and sort parameters (Rules 15, 94).
// FLOW: HTTP query -> GlobalValidationPipe -> SuperadminGymsListQueryDto -> ReadRepository.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

/** Query DTO extending canonical PaginationQueryDto (Rule 94). */
export class SuperadminGymsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by gym name, code, slug, or owner email' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({
    enum: ['All', 'ACTIVE', 'INACTIVE', 'SUSPENDED', 'TRIAL', 'EXPIRED', 'CANCELLED'],
  })
  @IsOptional()
  @IsIn(['All', 'ACTIVE', 'INACTIVE', 'SUSPENDED', 'TRIAL', 'EXPIRED', 'CANCELLED'])
  status?: string;

  @ApiPropertyOptional({
    description: 'Filter by plan name/label (All disables filter)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  plan?: string;

  @ApiPropertyOptional({
    enum: [
      'createdAt',
      'gymName',
      'accessStatus',
      'subscriptionState',
      'memberCount',
      'monthlyRevenue',
    ],
  })
  @IsOptional()
  @IsIn([
    'createdAt',
    'gymName',
    'accessStatus',
    'subscriptionState',
    'memberCount',
    'monthlyRevenue',
  ])
  sortBy?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
