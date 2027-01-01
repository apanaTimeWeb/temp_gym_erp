// RESPONSIBILITY: Validates query-string pagination, filters, sorting, and format params for automations GET routes (Rules 37, 94, 117).
// FLOW: GET /api/v1/manager/communications/automations* -> Global ValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsIn, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  CommAutomationChannel,
  CommAutomationType,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/communication-automation.entity';

const toOptionalBoolean = ({ value }: { value: unknown }): unknown => {
  if (value === 'true' || value === true) return true;
  if (value === 'false' || value === false) return false;
  return value;
};

/** Common format query DTO supporting ?format=json|rag on detail endpoint. */
export class ManagerCommAutomationsFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query parameters for GET /api/v1/manager/communications/automations list endpoint. */
export class ManagerCommAutomationsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: CommAutomationType })
  @IsOptional()
  @IsEnum(CommAutomationType)
  type?: CommAutomationType;

  @ApiPropertyOptional({ enum: CommAutomationChannel })
  @IsOptional()
  @IsEnum(CommAutomationChannel)
  channel?: CommAutomationChannel;

  @ApiPropertyOptional({ type: Boolean })
  @Transform(toOptionalBoolean)
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({
    enum: ['triggerEvent', 'title', 'sendTime', 'enabled', 'updatedAt'],
    default: 'triggerEvent',
  })
  @IsOptional()
  @IsIn(['triggerEvent', 'title', 'sendTime', 'enabled', 'updatedAt'])
  sortBy?: 'triggerEvent' | 'title' | 'sendTime' | 'enabled' | 'updatedAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
