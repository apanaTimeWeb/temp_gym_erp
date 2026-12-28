// RESPONSIBILITY: Validates query-string pagination, filters, sorting, and format params for support ticket GET routes (Rules 37, 94, 117).
// FLOW: GET /api/v1/manager/support-tickets* -> Global ValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  SUPPORT_TICKET_CATEGORIES,
  SUPPORT_TICKET_LIMITS,
  SupportTicketPriorityFilter,
  SupportTicketStatusFilter,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-constants/manager-support-tickets.constants';

const trimOptional = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.replace(/<[^>]*>/g, '').trim();
  return trimmed.length === 0 ? undefined : trimmed;
};

/** Common format query DTO supporting ?format=json|rag on stats and detail endpoints. */
export class ManagerSupportTicketsFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query parameters for GET /api/v1/manager/support-tickets list endpoint. */
export class ManagerSupportTicketsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by ticket number, subject, description, or category.' })
  @Transform(trimOptional)
  @IsOptional()
  @IsString()
  @MaxLength(SUPPORT_TICKET_LIMITS.SEARCH_MAX_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: SupportTicketStatusFilter, default: SupportTicketStatusFilter.ALL })
  @IsOptional()
  @IsEnum(SupportTicketStatusFilter)
  status?: SupportTicketStatusFilter;

  @ApiPropertyOptional({ enum: SupportTicketPriorityFilter, default: SupportTicketPriorityFilter.ALL })
  @IsOptional()
  @IsEnum(SupportTicketPriorityFilter)
  priority?: SupportTicketPriorityFilter;

  @ApiPropertyOptional({ enum: ['ALL', ...SUPPORT_TICKET_CATEGORIES], default: 'ALL' })
  @IsOptional()
  @IsIn(['ALL', ...SUPPORT_TICKET_CATEGORIES])
  category?: string;

  @ApiPropertyOptional({
    enum: ['updatedAt', 'createdAt', 'priority', 'status', 'ticketNumber', 'category'],
    default: 'updatedAt',
  })
  @IsOptional()
  @IsIn(['updatedAt', 'createdAt', 'priority', 'status', 'ticketNumber', 'category'])
  sortBy?: 'updatedAt' | 'createdAt' | 'priority' | 'status' | 'ticketNumber' | 'category';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
