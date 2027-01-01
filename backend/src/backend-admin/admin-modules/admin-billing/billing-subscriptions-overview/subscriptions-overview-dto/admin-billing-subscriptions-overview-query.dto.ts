// RESPONSIBILITY: Validated query DTO for GET fetchSubscription and fetchKPIs (Rules 12, 46, 117).
// FLOW: HTTP Query -> ValidationPipe -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional } from 'class-validator';

export class SubscriptionOverviewQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
