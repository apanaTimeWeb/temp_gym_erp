// RESPONSIBILITY: Pure announcement policy validators (audience safety blocking cross-gym MANAGERS, date window, lifecycle status derivation, LIKE escaping).
// FLOW: Orchestrator/QueryService -> pure domain functions (zero ORM deps).

import {
  ANNOUNCEMENTS_ALLOWED_AUDIENCES,
  ANNOUNCEMENTS_LIMITS,
  ANNOUNCEMENTS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-constants/admin-communication-notices-and-announcements.constants';
import {
  AnnouncementsInvalidAudienceException,
  AnnouncementsInvalidDatesException,
  AnnouncementsInvalidIdException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-exceptions/admin-communication-notices-and-announcements.exceptions';
import {
  AnnouncementAudience,
  AnnouncementStatus,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/announcement.entity';

const ALLOWED_AUDIENCE_SET = new Set<string>(ANNOUNCEMENTS_ALLOWED_AUDIENCES);

/** Normalizes and validates target audiences; explicitly rejects cross-gym MANAGERS. */
export function normalizeAnnouncementAudience(raw: readonly string[]): AnnouncementAudience[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new AnnouncementsInvalidAudienceException();
  const dedup = new Set<AnnouncementAudience>();
  for (const item of raw) {
    const code = item.trim().toUpperCase();
    if (!ALLOWED_AUDIENCE_SET.has(code)) throw new AnnouncementsInvalidAudienceException();
    dedup.add(code as AnnouncementAudience);
  }
  return Array.from(dedup);
}

/** Validates non-empty RFC UUID branch targeting list and deduplicates preserving order. */
export function normalizeTargetBranchIds(raw: readonly string[]): string[] {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > ANNOUNCEMENTS_LIMITS.MAX_TARGET_BRANCHES) {
    throw new AnnouncementsInvalidIdException();
  }
  const dedup = new Set<string>();
  for (const id of raw) {
    const trimmed = id.trim();
    if (!ANNOUNCEMENTS_PATTERNS.UUID.test(trimmed)) throw new AnnouncementsInvalidIdException();
    dedup.add(trimmed.toLowerCase());
  }
  return Array.from(dedup);
}

const ISO_DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/;

function parseStrictAnnouncementDate(raw: string): Date | null {
  const match = ISO_DATE_PREFIX_RE.exec(raw.trim());
  if (!match) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const civilCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    civilCheck.getUTCFullYear() !== year ||
    civilCheck.getUTCMonth() + 1 !== month ||
    civilCheck.getUTCDate() !== day
  ) {
    return null;
  }
  return parsed;
}

/** Parses publish/expiry ISO timestamps rejecting invalid calendar dates and enforcing `expiresAt >= publishedAt`. */
export function parseAnnouncementWindow(publishedRaw: string, expiresRaw: string): { publishedAt: Date; expiresAt: Date } {
  const publishedAt = parseStrictAnnouncementDate(publishedRaw);
  const expiresAt = parseStrictAnnouncementDate(expiresRaw);
  if (!publishedAt || !expiresAt || expiresAt.getTime() < publishedAt.getTime()) {
    throw new AnnouncementsInvalidDatesException();
  }
  return { publishedAt, expiresAt };
}

/** Derives canonical announcement status unless explicitly saved as DRAFT. */
export function deriveAnnouncementStatus(
  publishedAt: Date,
  expiresAt: Date,
  isDraft?: boolean,
  now: Date = new Date(),
): AnnouncementStatus {
  if (isDraft) return AnnouncementStatus.DRAFT;
  if (publishedAt.getTime() > now.getTime()) return AnnouncementStatus.SCHEDULED;
  if (expiresAt.getTime() < now.getTime()) return AnnouncementStatus.EXPIRED;
  return AnnouncementStatus.ACTIVE;
}

/** Escapes SQL LIKE wildcards so user search stays literal. */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}
