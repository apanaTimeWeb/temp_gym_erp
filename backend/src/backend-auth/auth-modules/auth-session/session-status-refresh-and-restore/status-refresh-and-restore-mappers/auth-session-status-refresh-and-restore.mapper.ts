// RESPONSIBILITY: Pure mapper and local RAG serializer for session-status-refresh-and-restore (Rules 89 & 117).
// FLOW: QueryController/Service -> toRag() omits tokens/secrets/raw sensitive fields.

import type { AuthDeviceSessionDomainModel } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-domain/auth-session-device-session.domain';
import type { AuthDeviceSessionEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-device-session.entity';
import type { AuthSessionPublicUser } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-types/auth-session-status-refresh-and-restore.types';

/** Pure mapper converting AuthDeviceSessionEntity -> domain model (Rule 89). */
export class AuthSessionMapper {
  /** Translates ORM device session row into pure domain model. */
  static toDomain(entity: AuthDeviceSessionEntity): AuthDeviceSessionDomainModel {
    return {
      id: entity.id,
      userId: entity.userId,
      deviceLabel: entity.deviceLabel,
      platform: entity.platform,
      appVersion: entity.appVersion,
      revokedAt: entity.revokedAt,
      createdAt: entity.createdAt,
    };
  }
}

/** Local RAG markdown projection for GET /api/v1/auth/me?format=rag (Rule 117 — zero PII email leak). */
export function mapAuthSessionUserToRag(user: AuthSessionPublicUser): string {
  return [
    `- name: ${user.name}`,
    `- role: ${user.role}`,
    `- tenantScoped: ${user.tenantId ? 'yes' : 'no'}`,
  ].join('\n');
}
