// RESPONSIBILITY: Validates POST /api/v1/landing/bookings request payload with 1:1 frontend Zod parity (Rules 3, 37, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> PublicLandingBookingCreateDto -> BookingService.

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

import {
  PUBLIC_BOOKING_WIRE_TYPES,
  type PublicBookingWireType,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';

const ISO_DATETIME_WITH_OFFSET_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;

function trimString({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/**
 * Request DTO mirroring frontend PublicLandingBookingApiPayloadSchema 1:1.
 * Trims strings before validation and enforces explicit timezone offset matching Zod datetime({ offset: true }).
 */
export class PublicLandingBookingCreateDto {
  @ApiProperty({ description: 'Visitor full name', maxLength: 120, example: 'Aarav Verma' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiProperty({
    description: 'Visitor email address',
    maxLength: 254,
    example: 'aarav@example.com',
  })
  @Transform(trimString)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ description: '10-digit Indian mobile number', example: '9876543210' })
  @Transform(trimString)
  @IsString()
  @Matches(/^\d{10}$/, { message: 'phone must be exactly 10 digits' })
  phone!: string;

  @ApiProperty({
    description: 'Preferred booking instant as ISO-8601 datetime with offset',
    example: '2026-12-28T00:00:00.000Z',
  })
  @Transform(trimString)
  @IsDateString({ strict: true })
  @Matches(ISO_DATETIME_WITH_OFFSET_PATTERN, {
    message: 'date must be an ISO-8601 datetime string with explicit timezone offset',
  })
  date!: string;

  @ApiProperty({
    description: 'Booking category selected on public landing form',
    enum: PUBLIC_BOOKING_WIRE_TYPES,
    example: 'trial',
  })
  @IsIn(PUBLIC_BOOKING_WIRE_TYPES)
  type!: PublicBookingWireType;
}
