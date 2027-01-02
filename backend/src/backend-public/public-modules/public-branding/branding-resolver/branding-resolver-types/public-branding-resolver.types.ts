// RESPONSIBILITY: Declares strict TypeScript interfaces for public-branding/branding-resolver (Rule 62).
// FLOW: Shared strictly inside branding-resolver across controller, service, repo, domain, mapper, and tests.

export interface PublicBrandingPayload {
  readonly isCustomDomain: boolean;
  readonly gymId: string | null;
  readonly gymName: string;
  readonly domain: string | null;
  readonly logoUrl: string | null;
  readonly primaryColor: string;
}

export interface CustomDomainBrandingRow {
  readonly gym_id: string;
  readonly domain: string;
  readonly logo_url: string | null;
  readonly primary_color: string | null;
  readonly gym_name: string | null;
}
