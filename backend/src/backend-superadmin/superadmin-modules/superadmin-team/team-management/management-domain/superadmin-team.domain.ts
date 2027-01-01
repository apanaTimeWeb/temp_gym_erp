// RESPONSIBILITY: Pure domain validator for team alert preference invariants (Rule 78).
// FLOW: Orchestrator -> SuperadminTeamDomain.assertUniqueAlertNames() -> write repo.

import { SuperadminTeamDuplicateAlertException } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-exceptions/superadmin-team-management.exceptions';

/** Pure domain rules enforcing unique alert preference names per update payload. */
export class SuperadminTeamDomain {
  /** Ensures every preference entry has a distinct trimmed name matching Zod UniqueAlertNames. */
  static assertUniqueAlertNames(names: readonly string[]): void {
    const seen = new Set<string>();
    for (const raw of names) {
      const normalized = raw.trim();
      if (seen.has(normalized)) {
        throw new SuperadminTeamDuplicateAlertException(normalized);
      }
      seen.add(normalized);
    }
  }
}
