// RESPONSIBILITY: Validates query parameters for inquiry list, stats, and plan lookup endpoints (Rules 3, 17, 92, 94, 117).
// FLOW: Global ValidationPipe (whitelist/forbidNonWhitelisted/transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  INQUIRY_LIMITS,
  INQUIRY_PATTERNS,
  INQUIRY_SORT_COLUMN_MAP,
  InquiryDateRangeFilter,
  InquiryStatusFilter,
  type InquirySortDirection,
  type InquirySortKey,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';

const SORT_KEYS = Object.keys(INQUIRY_SORT_COLUMN_MAP) as InquirySortKey[];

/** Paginated, filtered, and sorted query DTO for GET /api/v1/manager/inquiries. */
export class ManagerInquiriesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Case-insensitive search by lead name, phone, email, or interest.' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(INQUIRY_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: InquiryStatusFilter, description: 'Filter by pipeline status code.' })
  @IsOptional()
  @IsEnum(InquiryStatusFilter)
  status?: InquiryStatusFilter;

  @ApiPropertyOptional({ enum: InquiryDateRangeFilter, description: 'Date preset filter (`date` param).' })
  @IsOptional()
  @IsEnum(InquiryDateRangeFilter)
  date?: InquiryDateRangeFilter;

  @ApiPropertyOptional({ enum: InquiryDateRangeFilter, description: 'Alias date preset filter (`range` param).' })
  @IsOptional()
  @IsEnum(InquiryDateRangeFilter)
  range?: InquiryDateRangeFilter;

  @ApiPropertyOptional({ example: '2026-12-01', description: 'Inclusive start date (YYYY-MM-DD).' })
  @IsOptional()
  @Matches(INQUIRY_PATTERNS.ISO_DATE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Inclusive end date (YYYY-MM-DD).' })
  @IsOptional()
  @Matches(INQUIRY_PATTERNS.ISO_DATE)
  endDate?: string;

  @ApiPropertyOptional({ enum: SORT_KEYS, default: 'createdAt' })
  @IsOptional()
  @IsIn(SORT_KEYS)
  sortBy?: InquirySortKey = 'createdAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.toLowerCase() : value))
  @IsIn(['asc', 'desc'])
  sortOrder?: InquirySortDirection = 'desc';
}

/** Query DTO for GET /api/v1/manager/inquiries/stats. */
export class ManagerInquiriesStatsQueryDto {
  @ApiPropertyOptional({ enum: InquiryDateRangeFilter })
  @IsOptional()
  @IsEnum(InquiryDateRangeFilter)
  range?: InquiryDateRangeFilter;

  @ApiPropertyOptional({ enum: InquiryDateRangeFilter })
  @IsOptional()
  @IsEnum(InquiryDateRangeFilter)
  date?: InquiryDateRangeFilter;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Matches(INQUIRY_PATTERNS.ISO_DATE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(INQUIRY_PATTERNS.ISO_DATE)
  endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}

/** Lightweight format query DTO for lookup endpoints supporting `?format=rag`. */
export class ManagerInquiriesFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
