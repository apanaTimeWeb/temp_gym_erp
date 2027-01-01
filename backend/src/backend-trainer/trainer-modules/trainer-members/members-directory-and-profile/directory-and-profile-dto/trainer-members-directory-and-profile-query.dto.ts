// RESPONSIBILITY: Validates query parameters for trainer members directory, lookups, and ?format=rag (Rules 3, 17, 94, 117).
// FLOW: QueryController -> ValidationPipe(transform, whitelist, forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import {
  TRAINER_MEMBERS_BOUNDS,
  TRAINER_MEMBERS_PROGRESS_FILTERS,
  TRAINER_MEMBERS_SORT_DIRECTIONS,
  TRAINER_MEMBERS_SORT_FIELDS,
  TRAINER_MEMBERS_STATUS_FILTERS,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-constants/trainer-members-directory-and-profile.constants';

import type {
  TrainerMembersProgressFilter,
  TrainerMembersSortDirection,
  TrainerMembersSortField,
  TrainerMembersStatusFilter,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-types/trainer-members-directory-and-profile.types';

/** Format-only query DTO for non-paginated GET endpoints supporting ?format=rag (Rule 117). */
export class TrainerMembersFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}

/** Query DTO matching FE member directory pagination, filter, search, and sort contracts 1:1. */
export class TrainerMembersListQueryDto extends TrainerMembersFormatQueryDto {
  @ApiPropertyOptional({ default: TRAINER_MEMBERS_BOUNDS.DEFAULT_PAGE, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = TRAINER_MEMBERS_BOUNDS.DEFAULT_PAGE;

  @ApiPropertyOptional({
    default: TRAINER_MEMBERS_BOUNDS.DEFAULT_LIMIT,
    minimum: TRAINER_MEMBERS_BOUNDS.MIN_LIMIT,
    maximum: TRAINER_MEMBERS_BOUNDS.MAX_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(TRAINER_MEMBERS_BOUNDS.MIN_LIMIT)
  @Max(TRAINER_MEMBERS_BOUNDS.MAX_LIMIT)
  limit: number = TRAINER_MEMBERS_BOUNDS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ maxLength: TRAINER_MEMBERS_BOUNDS.MAX_SEARCH_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(TRAINER_MEMBERS_BOUNDS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: TRAINER_MEMBERS_STATUS_FILTERS, default: 'All' })
  @IsOptional()
  @IsIn(TRAINER_MEMBERS_STATUS_FILTERS)
  status: TrainerMembersStatusFilter = 'All';

  @ApiPropertyOptional({ enum: TRAINER_MEMBERS_PROGRESS_FILTERS, default: 'All' })
  @IsOptional()
  @IsIn(TRAINER_MEMBERS_PROGRESS_FILTERS)
  progressStatus: TrainerMembersProgressFilter = 'All';

  @ApiPropertyOptional({ enum: TRAINER_MEMBERS_SORT_FIELDS, default: 'name' })
  @IsOptional()
  @IsIn(TRAINER_MEMBERS_SORT_FIELDS)
  sortBy: TrainerMembersSortField = 'name';

  @ApiPropertyOptional({ enum: TRAINER_MEMBERS_SORT_DIRECTIONS, default: 'asc' })
  @IsOptional()
  @IsIn(TRAINER_MEMBERS_SORT_DIRECTIONS)
  sortDirection: TrainerMembersSortDirection = 'asc';
}
