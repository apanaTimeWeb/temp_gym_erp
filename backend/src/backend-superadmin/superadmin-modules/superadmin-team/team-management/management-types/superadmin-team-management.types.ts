// RESPONSIBILITY: Defines TypeScript contracts matching SuperadminTeamResponseSchema 1:1 (Rule 115).
// FLOW: ReadRepo -> Orchestrator -> Controllers -> ApiSuccess.

/** Wire shape for a platform team user row (zero password/MFA secrets). */
export interface TeamUserWireItem {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: string;
  readonly status: string;
  readonly mfa: string | null;
  readonly lastLogin: string | null;
}

/** Wire shape for a platform RBAC role summary row. */
export interface TeamRoleWireItem {
  readonly name: string;
  readonly scope: string;
  readonly permissions: number;
}

/** Wire shape for a platform team alert preference item. */
export interface TeamAlertWireItem {
  readonly name: string;
  readonly channel: string;
  readonly threshold: string;
  readonly enabled: boolean;
}

/** Full payload strictly matching SuperadminTeamResponseSchema. */
export interface SuperadminTeamResponsePayload {
  readonly users: readonly TeamUserWireItem[];
  readonly roles: readonly TeamRoleWireItem[];
  readonly alerts: readonly TeamAlertWireItem[];
}
