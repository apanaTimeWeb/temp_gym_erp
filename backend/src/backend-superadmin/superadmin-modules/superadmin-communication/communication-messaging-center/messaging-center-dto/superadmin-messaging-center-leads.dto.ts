// RESPONSIBILITY: Validated DTO for triaging public_bookings and public_contacts status in Messaging Center (Rules 12, 46, 95).
// FLOW: PATCH /api/v1/superadmin/messaging/public-{bookings,contacts}/:id -> ValidationPipe -> CommandController.

import { ApiProperty } from '@nestjs/swagger';

import { IsIn, IsString } from 'class-validator';

/** Request body updating public_bookings.status. */
export class SuperadminUpdateBookingStatusDto {
  @ApiProperty({ enum: ['NEW', 'CONTACTED', 'CONVERTED', 'CLOSED'] })
  @IsString()
  @IsIn(['NEW', 'CONTACTED', 'CONVERTED', 'CLOSED'])
  status!: 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED';
}

/** Request body updating public_contacts.status. */
export class SuperadminUpdateContactStatusDto {
  @ApiProperty({ enum: ['NEW', 'REVIEWED', 'RESOLVED'] })
  @IsString()
  @IsIn(['NEW', 'REVIEWED', 'RESOLVED'])
  status!: 'NEW' | 'REVIEWED' | 'RESOLVED';
}
