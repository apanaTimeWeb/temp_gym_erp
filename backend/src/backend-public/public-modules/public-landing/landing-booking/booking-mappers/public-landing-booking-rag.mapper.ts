// RESPONSIBILITY: Local RAG markdown serializer for landing-booking read projections (Rule 117 — zero global helpers).
// FLOW: @RagResponse(mapBookingToRag) + GET ?format=rag -> token-optimized markdown bullet output.

import type { PublicLandingBookingDomainModel } from '@/backend-public/public-modules/public-landing/landing-booking/booking-domain/public-landing-booking.domain';

/**
 * Serializes booking domain model(s) into compact markdown excluding raw PII fields.
 *
 * @param data - Single booking record or list of booking records.
 */
export function mapPublicLandingBookingToRag(
  data: PublicLandingBookingDomainModel | readonly PublicLandingBookingDomainModel[],
): string {
  const rows = Array.isArray(data) ? data : [data];
  if (rows.length === 0) {
    return 'No booking requests found.';
  }
  return rows
    .map(
      (item) =>
        `- type: ${item.bookingType} | status: ${item.status} | bookingDate: ${item.bookingDate.toISOString()}`,
    )
    .join('\n');
}
