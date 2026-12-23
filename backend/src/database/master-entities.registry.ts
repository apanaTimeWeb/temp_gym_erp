// RESPONSIBILITY: Explicit host composition registry of ALL MASTER_DB TypeORM entities (zero core/infra -> feature coupling).
// FLOW: AppModule constructor & scripts/run-migrations.ts -> registers entities with DatabaseConfig.

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsLogEntity } from '@/core/entities/events-log.entity';
import { EventsOutboxEntity } from '@/core/entities/events-outbox.entity';
import { IdempotencyKeyEntity } from '@/core/entities/idempotency-key.entity';

import { AuthUserTenantMembershipEntity } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-user-tenant-membership.entity';
import { AuthUserEntity } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-user.entity';
import { AuthDeviceSessionEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-device-session.entity';
import { AuthPushDeviceEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-push-device.entity';
import { AuthRefreshTokenEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-refresh-token.entity';
import { PublicLandingBookingEntity } from '@/backend-public/public-modules/public-landing/landing-booking/booking-repositories/public-landing-booking.entity';
import { PublicLandingContactEntity } from '@/backend-public/public-modules/public-landing/landing-contact/contact-repositories/public-landing-contact.entity';

/** Authoritative MASTER_DB entity list composed outside src/core/ and src/infrastructure/. */
export const MASTER_HOST_ENTITIES = [
  EventsOutboxEntity,
  IdempotencyKeyEntity,
  AuditLogEntity,
  EventsLogEntity,
  PublicLandingBookingEntity,
  PublicLandingContactEntity,
  AuthUserEntity,
  AuthUserTenantMembershipEntity,
  AuthDeviceSessionEntity,
  AuthRefreshTokenEntity,
  AuthPushDeviceEntity,
] as const;
