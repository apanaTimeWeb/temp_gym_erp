// RESPONSIBILITY: Validated DTO for store order cancel and return/restock commands (Rules 12, 37, 46).
// FLOW: HTTP JSON body -> ValidationPipe -> ManagerStoreOrderManagementCommandController -> LifecycleService.

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

/** Request payload for `POST /orders/:id/cancel` and `POST /orders/:id/return`. */
export class StoreOrderReasonDto {
  @ApiProperty({ minLength: 3, maxLength: 300, description: 'Audit reason for cancelling or returning this order.' })
  @Transform(({ value }) => (typeof value === 'string' ? sanitizePlainText(value) : value))
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  reason!: string;
}
