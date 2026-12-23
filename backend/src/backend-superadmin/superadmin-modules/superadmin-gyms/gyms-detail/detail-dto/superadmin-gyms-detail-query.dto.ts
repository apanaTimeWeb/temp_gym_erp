// RESPONSIBILITY: Validates GET /api/v1/superadmin/gym-detail/business-overview query params (Rule 15).
// FLOW: HTTP query -> GlobalValidationPipe -> SuperadminGymDetailQueryDto.

import { ApiProperty } from '@nestjs/swagger';

import { IsUUID } from 'class-validator';

/** Query DTO requiring strict UUIDv4 gymId matching SUPERADMIN_GYMS_DETAIL_API.GYM_DETAIL.BACKEND_API.BY_GYM. */
export class SuperadminGymDetailQueryDto {
  @ApiProperty({ format: 'uuid', description: 'Target platform_gyms UUIDv4 identifier' })
  @IsUUID('4')
  gymId!: string;
}
