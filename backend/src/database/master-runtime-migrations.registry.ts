// RESPONSIBILITY: Explicit chronological ordered host registry for ALL MASTER_DB migrations (Rule 24A).
// FLOW: Host composition layer (AppModule & scripts/run-migrations.ts) -> aggregates pure core + feature MASTER_DB migrations.

import { MASTER_RUNTIME_MIGRATIONS as CORE_MASTER_MIGRATIONS } from '@/core/database/master-runtime-migrations.registry';

import { AuthLoginCreateUsersAndMemberships1766477020000 } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-migrations/1766477020000-AuthLogin-CreateUsersAndMemberships';
import { AuthSessionCreateSessionTables1766477080000 } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-migrations/1766477080000-AuthSession-CreateSessionTables';
import { PublicLandingBookingCreateTable1766476900000 } from '@/backend-public/public-modules/public-landing/landing-booking/booking-migrations/1766476900000-PublicLandingBooking-CreateTable';
import { PublicLandingContactCreateTable1766476960000 } from '@/backend-public/public-modules/public-landing/landing-contact/contact-migrations/1766476960000-PublicLandingContact-CreateTable';
import { SuperadminGymsDirectoryCreatePlatformGymsTables1766477140000 } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-migrations/1766477140000-SuperadminGymsDirectory-CreatePlatformGymsTables';
import { SuperadminTeamCreateRbacAndAlertTables1766477200000 } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-migrations/1766477200000-SuperadminTeam-CreateRbacAndAlertTables';

/**
 * Authoritative host-level ordered MASTER_DB migrations registry (ZERO wildcard globs — Rule 24A).
 * Lives at src/database/ composition root so src/core/ and src/infrastructure/ never import feature modules.
 */
export const MASTER_RUNTIME_MIGRATIONS = [
  ...CORE_MASTER_MIGRATIONS,
  PublicLandingBookingCreateTable1766476900000,
  PublicLandingContactCreateTable1766476960000,
  AuthLoginCreateUsersAndMemberships1766477020000,
  AuthSessionCreateSessionTables1766477080000,
  SuperadminGymsDirectoryCreatePlatformGymsTables1766477140000,
  SuperadminTeamCreateRbacAndAlertTables1766477200000,
] as const;
