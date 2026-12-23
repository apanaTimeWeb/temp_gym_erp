// RESPONSIBILITY: Validates POST /api/v1/landing/bookings request payload with 1:1 frontend Zod parity (Rules 3, 37, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> PublicLandingBookingCreateDto -> BookingService.

import { ApiProperty } from '@nestjs/swagger';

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

/**
 * Request DTO mirroring frontend PublicLandingBookingApiPayloadSchema 1:1.
 * Strict format ceilings prevent 400 mismatches against valid frontend form submissions (Rule 3).
 */
export class PublicLandingBookingCreateDto {
  @ApiProperty({ description: 'Visitor full name', maxLength: 120, example: 'Aarav Verma' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiProperty({
    description: 'Visitor email address',
    maxLength: 254,
    example: 'aarav@example.com',
  })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ description: '10-digit Indian mobile number', example: '9876543210' })
  @IsString()
  @Matches(/^\d{10}$/, { message: 'phone must be exactly 10 digits' })
  phone!: string;

  @ApiProperty({
    description: 'Preferred booking instant as ISO-8601 datetime with offset',
    example: '2026-12-28T10:30:00+05:30',
  })
  @IsDateString({ strict: true })
  date!: string;

  @ApiProperty({
    description: 'Booking category selected on public landing form',
    enum: PUBLIC_BOOKING_WIRE_TYPES,
    example: 'trial',
  })
  @IsIn(PUBLIC_BOOKING_WIRE_TYPES)
  type!: PublicBookingWireType;
}
