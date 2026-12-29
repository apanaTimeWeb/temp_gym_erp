// RESPONSIBILITY: Swagger/OpenAPI response DTO classes for admin-profile/profile-overview (Rules 67, 82A).
// FLOW: OpenAPI metadata & contract docs.

import { ApiProperty } from '@nestjs/swagger';

export class AdminProfileDataDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() email!: string;
  @ApiProperty() phone!: string;
  @ApiProperty({ example: 'ADMIN' }) role!: string;
  @ApiProperty() branchName!: string;
  @ApiProperty({ format: 'date-time' }) joinedAt!: string;
  @ApiProperty({ example: 'A' }) avatarInitial!: string;
}

export class AdminProfileResponseDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty() message!: string;
  @ApiProperty({ type: AdminProfileDataDto }) data!: AdminProfileDataDto;
  @ApiProperty() requestId!: string;
}

export class AdminPasswordResponseDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty() message!: string;
  @ApiProperty({ type: 'object', additionalProperties: false, nullable: true, example: null }) data!: null;
  @ApiProperty() requestId!: string;
}
