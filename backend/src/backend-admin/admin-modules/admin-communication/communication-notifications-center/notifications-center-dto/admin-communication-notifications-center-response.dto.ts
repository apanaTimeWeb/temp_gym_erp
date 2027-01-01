// RESPONSIBILITY: Swagger OpenAPI response DTOs for communication-notifications-center (Rules 67, 82A).
// FLOW: QueryController/CommandController @ApiResponse -> OpenAPI docs.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { NotificationSeverity } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/notification.entity';

export class AdminNotificationResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() body!: string;
  @ApiProperty({ enum: NotificationSeverity }) severity!: NotificationSeverity;
  @ApiProperty() read!: boolean;
  @ApiProperty() createdAt!: string;
  @ApiPropertyOptional({ nullable: true }) readAt!: string | null;
  @ApiPropertyOptional({ format: 'uuid' }) branchId?: string;
  @ApiPropertyOptional() branchName?: string;
}
