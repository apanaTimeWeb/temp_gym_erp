// RESPONSIBILITY: Local RAG markdown serializer for public branding omitting internal gymId UUID (Rule 117).
// FLOW: @RagResponse(mapPublicBrandingToRag) -> ResponseInterceptor detects ?format=rag -> text/markdown; charset=utf-8.

import type { PublicBrandingPayload } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-types/public-branding-resolver.types';

/** Projects resolved public branding into markdown without exposing internal gymId. */
export function mapPublicBrandingToRag(data: PublicBrandingPayload): string {
  return [
    `# Branding — ${data.gymName}`,
    `- Custom Domain: ${data.isCustomDomain ? 'yes' : 'no'}`,
    `- Domain: ${data.domain ?? 'platform-default'}`,
    `- Primary Color: ${data.primaryColor}`,
    `- Logo Configured: ${data.logoUrl ? 'yes' : 'no'}`,
  ].join('\n');
}
