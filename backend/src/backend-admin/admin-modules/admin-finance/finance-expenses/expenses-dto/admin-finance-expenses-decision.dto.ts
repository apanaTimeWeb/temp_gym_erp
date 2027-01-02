// RESPONSIBILITY: Validated DTO for Admin expense approve/reject actions.
// FLOW: HTTP PATCH -> ValidationPipe -> CommandController -> CommandService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Optional decision note/reason attached to expense approval or rejection. */
export class AdminExpenseDecisionDto {
  @ApiPropertyOptional({ maxLength: 300, example: 'Bill verified with vendor invoice.' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(300)
  reason?: string;
}
