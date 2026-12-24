// RESPONSIBILITY: Defines root update payload and GET query DTOs for settings-management (Rules 37, 98, 117).
// FLOW: Controllers -> ValidationPipe(whitelist, forbidNonWhitelisted) -> QueryService / Orchestrator.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsObject, IsOptional, ValidateNested } from 'class-validator';

import {
  AppIntegrationSettingsUpdateDto,
  GymProfileUpdateDto,
  NotificationsSettingsUpdateDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-dto/admin-settings-management-sections-a.dto';
import {
  GeneralSettingsUpdateDto,
  GstTaxSettingsUpdateDto,
  PaymentGatewaySettingsUpdateDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-dto/admin-settings-management-sections-b.dto';

/** Query DTO supporting universal `?format=rag` projection on read endpoints (Rule 117). */
export class AdminSettingsQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Root partial-section mutation DTO for POST /api/v1/admin/settings/updateSettings. */
export class AdminSettingsUpdateDto {
  @ApiPropertyOptional({ type: GymProfileUpdateDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => GymProfileUpdateDto)
  profile?: GymProfileUpdateDto;

  @ApiPropertyOptional({ type: NotificationsSettingsUpdateDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => NotificationsSettingsUpdateDto)
  notifications?: NotificationsSettingsUpdateDto;

  @ApiPropertyOptional({ type: AppIntegrationSettingsUpdateDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => AppIntegrationSettingsUpdateDto)
  integration?: AppIntegrationSettingsUpdateDto;

  @ApiPropertyOptional({ type: GstTaxSettingsUpdateDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => GstTaxSettingsUpdateDto)
  gst?: GstTaxSettingsUpdateDto;

  @ApiPropertyOptional({ type: PaymentGatewaySettingsUpdateDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => PaymentGatewaySettingsUpdateDto)
  payment?: PaymentGatewaySettingsUpdateDto;

  @ApiPropertyOptional({ type: GeneralSettingsUpdateDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => GeneralSettingsUpdateDto)
  general?: GeneralSettingsUpdateDto;
}
