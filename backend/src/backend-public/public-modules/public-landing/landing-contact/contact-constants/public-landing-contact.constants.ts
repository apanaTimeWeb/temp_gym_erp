// RESPONSIBILITY: Defines local constants, enums, and event names for public-landing/landing-contact (Rules 5, 0A.2 #7, 95).
// FLOW: Contact DTO/Entity/Service/Exception -> local constants -> zero sibling imports.

/** Follow-up lifecycle status for public contact inquiries (Rule 95). */
export enum PublicContactStatus {
  NEW = 'NEW',
  REVIEWED = 'REVIEWED',
  RESOLVED = 'RESOLVED',
}

/** Local domain event constant aggregated into src/core/event-registry.constants.ts (Rule 0A.2 #7). */
export const PUBLIC_LANDING_CONTACT_EVENTS = {
  SUBMITTED: 'PUBLIC.CONTACT.SUBMITTED',
} as const;

/** Local error codes (Rule 64). */
export const PUBLIC_LANDING_CONTACT_ERROR_CODES = {
  NOT_FOUND: 'PUBLIC.CONTACT.NOT_FOUND',
  INVALID_CONTENT: 'PUBLIC.CONTACT.INVALID_CONTENT',
} as const;

/** Translation keys backed by contact-locales/{en,hi} (Rule 107). */
export const PUBLIC_LANDING_CONTACT_I18N_KEYS = {
  NOT_FOUND: 'errors.landing_contact.notFound',
  INVALID_CONTENT: 'errors.landing_contact.invalidContent',
  CREATED: 'messages.landing_contact.created',
} as const;
