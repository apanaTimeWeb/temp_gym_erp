// RESPONSIBILITY: Local RAG markdown serializer for landing-contact read projections (Rule 117 — zero global helpers).
// FLOW: @RagResponse(mapPublicLandingContactToRag) + GET ?format=rag -> markdown bullet output without raw PII.

import type { PublicLandingContactDomainModel } from '@/backend-public/public-modules/public-landing/landing-contact/contact-domain/public-landing-contact.domain';

/** Serializes contact inquiry records into token-optimized markdown excluding raw email PII. */
export function mapPublicLandingContactToRag(
  data: PublicLandingContactDomainModel | readonly PublicLandingContactDomainModel[],
): string {
  const rows = Array.isArray(data) ? data : [data];
  if (rows.length === 0) {
    return 'No contact inquiries found.';
  }
  return rows
    .map(
      (item) =>
        `- status: ${item.status} | createdAt: ${item.createdAt.toISOString()} | length: ${item.message.length} chars`,
    )
    .join('\n');
}
