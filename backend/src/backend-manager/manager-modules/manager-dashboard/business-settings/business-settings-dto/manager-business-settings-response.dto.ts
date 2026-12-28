// RESPONSIBILITY: Swagger/OpenAPI response schema for GET/PATCH /api/v1/manager/settings (Rule 116).
// FLOW: Controllers @ApiResponse -> OpenAPI documentation matching frontend managerAllSettingsSchema 1:1.

import { ApiProperty } from '@nestjs/swagger';

import type {
  ManagerGymProfileWire,
  ManagerMembershipSettingsWire,
  ManagerNotificationTemplateWire,
  ManagerOperatingHoursDayWire,
  ManagerSettingsPreferencesWire,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';

/** OpenAPI schema for complete ManagerAllSettings response envelope data. */
export class ManagerAllSettingsResponseDto {
  @ApiProperty({ type: Object })
  preferences!: ManagerSettingsPreferencesWire;

  @ApiProperty({ type: Object })
  gymProfile!: ManagerGymProfileWire;

  @ApiProperty({ type: [Object] })
  operatingHours!: ManagerOperatingHoursDayWire[];

  @ApiProperty({ type: Object })
  membershipSettings!: ManagerMembershipSettingsWire;

  @ApiProperty({ type: [Object] })
  notificationTemplates!: ManagerNotificationTemplateWire[];
}
