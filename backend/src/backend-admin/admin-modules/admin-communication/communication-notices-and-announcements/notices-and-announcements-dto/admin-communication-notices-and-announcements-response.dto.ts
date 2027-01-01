// RESPONSIBILITY: Swagger OpenAPI response DTOs for communication-notices-and-announcements (Rules 67, 82A).
// FLOW: QueryController/CommandController @ApiResponse -> OpenAPI docs.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  AnnouncementAudience,
  AnnouncementPriority,
  AnnouncementStatus,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/announcement.entity';

export class AnnouncementResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() body!: string;
  @ApiProperty({ enum: AnnouncementPriority }) priority!: AnnouncementPriority;
  @ApiProperty({ enum: AnnouncementStatus }) status!: AnnouncementStatus;
  @ApiProperty({ enum: AnnouncementAudience, isArray: true }) audience!: AnnouncementAudience[];
  @ApiProperty({ type: [String] }) gymIds!: string[];
  @ApiProperty({ type: [String] }) gymNames!: string[];
  @ApiPropertyOptional({ nullable: true }) publishedAt!: string | null;
  @ApiPropertyOptional({ nullable: true }) expiresAt!: string | null;
  @ApiProperty() createdBy!: string;
  @ApiProperty() createdAt!: string;
  @ApiProperty() viewCount!: number;
  @ApiProperty() acknowledgedCount!: number;
  @ApiProperty() isPinned!: boolean;
}

export class AnnouncementKpiResponseDto {
  @ApiProperty() total!: number;
  @ApiProperty() active!: number;
  @ApiProperty() scheduled!: number;
  @ApiProperty() expired!: number;
  @ApiProperty() draft!: number;
  @ApiProperty() totalViews!: number;
  @ApiProperty() pinned!: number;
}
