// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/subscriptions/fetchPlans (Rules 12, 46, 117).
// FLOW: HTTP Query -> ValidationPipe -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional } from 'class-validator';

export class ListSubscriptionPlansQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
