// RESPONSIBILITY: Resolves unmatched Superadmin role URLs through the existing role-level not-found boundary.
import { notFound } from 'next/navigation';

/** Route-only fallback; declared static and dynamic feature routes retain precedence. */
export default function SuperadminUnmatchedRoute(): never {
  notFound();
}
