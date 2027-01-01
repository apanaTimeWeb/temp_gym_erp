// RESPONSIBILITY: Pure domain model and publication-date helpers for platform release notes (Rule 89).
// FLOW: Repos/Services -> ReleaseNoteDomainModel / resolvePublishedAt / isPgUniqueViolation -> mappers/writes.

/** Pure domain model representing one platform release note. */
export class ReleaseNoteDomainModel {
  constructor(
    public readonly id: string,
    public readonly version: string,
    public readonly title: string,
    public readonly content: string,
    public readonly publishedAt: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  /** Returns true when the release note is visible to tenants. */
  get isPublished(): boolean {
    return this.publishedAt !== null;
  }

  /** Returns effective display date matching publishedAt for published entries and createdAt for drafts. */
  get effectiveDate(): Date {
    return this.publishedAt ?? this.createdAt;
  }
}

/** Resolves UTC published_at timestamp respecting explicit draft flag and optional ISO date. */
export function resolvePublishedAt(
  isPublished: boolean | undefined,
  rawDate: string | undefined,
): Date | null {
  if (isPublished === false) return null;
  if (rawDate) {
    const parsed = new Date(rawDate);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

/** Returns true when a TypeORM/pg error carries PostgreSQL unique-violation SQLSTATE 23505. */
export function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}
