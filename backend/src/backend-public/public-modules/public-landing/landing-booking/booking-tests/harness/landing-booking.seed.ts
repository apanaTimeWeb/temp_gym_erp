// RESPONSIBILITY: Standalone harness seed helper for landing-booking offline tests (Rule 0G-B & Gate 8).
// FLOW: landing-booking.harness.ts -> seedLandingBookingHarness() -> deterministic fixture rows.

import {
  PublicBookingStatus,
  PublicBookingType,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';

import type { PublicLandingBookingCreateInput } from '@/backend-public/public-modules/public-landing/landing-booking/booking-types/public-landing-booking.types';

/** Deterministic harness seed records (never run against production DBs — Rule 0G-B). */
export function buildLandingBookingHarnessSeed(): PublicLandingBookingCreateInput[] {
  return [
    {
      name: 'Aarav Verma',
      email: 'aarav@example.com',
      phone: '9876543210',
      bookingDate: new Date('2026-12-28T05:00:00.000Z'),
      bookingType: PublicBookingType.TRIAL,
      status: PublicBookingStatus.NEW,
    },
    {
      name: 'Meera Nair',
      email: 'meera@example.com',
      phone: '9876543211',
      bookingDate: new Date('2026-12-29T06:00:00.000Z'),
      bookingType: PublicBookingType.MEMBERSHIP,
      status: PublicBookingStatus.CONTACTED,
    },
  ];
}
