// RESPONSIBILITY: Local constants, limits, event names, and error codes for release-notes (Rules 50, 64, 95).
// FLOW: DTOs / Exceptions / Repos / Services -> shared submodule constants.

/** Canonical 3-part durable domain event names emitted by release-notes (Rule 50). */
export const SUPERADMIN_RELEASE_NOTES_EVENTS = Object.freeze({
  CREATED: 'SUPERADMIN.RELEASE_NOTE.CREATED',
  UPDATED: 'SUPERADMIN.RELEASE_NOTE.UPDATED',
  DELETED: 'SUPERADMIN.RELEASE_NOTE.DELETED',
} as const);

/** Canonical 3-part error codes for release-notes exceptions (Rule 64). */
export const SUPERADMIN_RELEASE_NOTES_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'SUPERADMIN.RELEASE_NOTE.UNAUTHENTICATED',
  NOT_FOUND: 'SUPERADMIN.RELEASE_NOTE.NOT_FOUND',
  DUPLICATE_VERSION: 'SUPERADMIN.RELEASE_NOTE.DUPLICATE_VERSION',
  INVALID_PAYLOAD: 'SUPERADMIN.RELEASE_NOTE.INVALID_PAYLOAD',
} as const);

/** Operational bounds preventing unbounded reads and oversized notes. */
export const RELEASE_NOTES_LIMITS = Object.freeze({
  MAX_NOTES_LIST: 200,
  MAX_FLAGS_PROJECTION: 500,
  MAX_VERSION_LENGTH: 32,
  MAX_TITLE_LENGTH: 160,
  MAX_CONTENT_LENGTH: 20_000,
} as const);

/** Audit entity_type marker for immutable audit_logs entries. */
export const RELEASE_NOTE_AUDIT_ENTITY_TYPE = 'platform_release_notes';
