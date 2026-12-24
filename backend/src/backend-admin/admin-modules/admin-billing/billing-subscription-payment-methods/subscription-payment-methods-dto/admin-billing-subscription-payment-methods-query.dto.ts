// RESPONSIBILITY: Validated query DTO for fetchPaymentMethods GET endpoint (Rules 12, 46, 117).
// FLOW: HTTP Query String -> ValidationPipe(whitelist, forbidNonWhitelisted) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional } from 'class-validator';

/** Query DTO supporting Rule 117 `?format=rag` projection. */
export class AdminPaymentMethodsFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
