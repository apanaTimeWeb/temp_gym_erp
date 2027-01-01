// RESPONSIBILITY: Validates query params for GET /api/v1/trainer/sessions (Rules 10, 46, 117).
// FLOW: QueryController -> ValidationPipe -> TrainerSessionsListQueryDto.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TRAINER_SESSION_FILTERS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-constants/trainer-coaching-sessions.constants';

import type { TrainerSessionFilter } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';

/** Query DTO supporting optional calendar date, type filter, and ?format=rag. */
export class TrainerSessionsListQueryDto {
  @ApiPropertyOptional({ example: '2026-12-28' })
  @IsOptional() @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date?: string;

  @ApiPropertyOptional({ enum: TRAINER_SESSION_FILTERS, default: 'All' })
  @IsOptional() @IsIn(TRAINER_SESSION_FILTERS)
  filter: TrainerSessionFilter = 'All';

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
