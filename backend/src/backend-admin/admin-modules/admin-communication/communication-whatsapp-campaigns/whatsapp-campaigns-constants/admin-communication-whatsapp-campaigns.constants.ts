// RESPONSIBILITY: Centralizes canonical SCREAMING_SNAKE_CASE audience segments, limits, cache config, error codes, and safe messages for communication-whatsapp-campaigns (Rules 44, 95, 106).
// FLOW: DTOs/Repos/Services/Controllers -> shared module constants.

/** Canonical campaign audience segments (Rule 95). */
export enum CampaignAudienceCode {
  PENDING_FEES = 'PENDING_FEES',
  EXPIRING_SOON = 'EXPIRING_SOON',
  ALL_ACTIVE = 'ALL_ACTIVE',
}

export const CAMPAIGN_AUDIENCE_DEFINITIONS = [
  {
    id: CampaignAudienceCode.PENDING_FEES,
    name: 'Members with Pending Fees',
    description: 'Active members with an outstanding due balance.',
  },
  {
    id: CampaignAudienceCode.EXPIRING_SOON,
    name: 'Memberships Expiring This Week',
    description: 'Active members whose subscription ends within the next 7 days.',
  },
  {
    id: CampaignAudienceCode.ALL_ACTIVE,
    name: 'All Active Members',
    description: 'All active members enrolled across the selected branch scope.',
  },
] as const;

export const CAMPAIGNS_LIMITS = {
  DEFAULT_PAGE: 1,
  MAX_PAGE: 10_000,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
  EXPIRING_DAYS_WINDOW: 7,
} as const;

export const CAMPAIGNS_CACHE_CONFIG = {
  NAMESPACE: 'admin-comm-campaigns',
  TTL_SECONDS: 45,
} as const;

export const CAMPAIGNS_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

export const CAMPAIGNS_ERROR_CODES = {
  UNAUTHENTICATED: 'CAMPAIGNS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'CAMPAIGNS.ID.INVALID',
  INVALID_AUDIENCE: 'CAMPAIGNS.AUDIENCE.INVALID',
  BRANCH_NOT_FOUND: 'CAMPAIGNS.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'CAMPAIGNS.QUERY.FAILED',
} as const;

export const CAMPAIGNS_MESSAGES = {
  AUDIENCES_FETCHED: 'Campaign audiences fetched successfully.',
  TEMPLATES_FETCHED: 'Campaign templates fetched successfully.',
  RECIPIENTS_FETCHED: 'Campaign recipients fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access WhatsApp campaigns.',
  ERR_INVALID_ID: 'Branch identifier must be a valid UUID.',
  ERR_INVALID_AUDIENCE: 'Audience identifier must be PENDING_FEES, EXPIRING_SOON, or ALL_ACTIVE.',
  ERR_BRANCH_NOT_FOUND: 'Requested branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load campaign data at this time.',
} as const;
