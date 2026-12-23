// RESPONSIBILITY: 8-state offline mock scenario catalog for settings-general unit/contract tests (Gate 8).
// FLOW: Unit/contract specs -> SETTINGS_GENERAL_MOCK_SCENARIOS (never imported by production code).

import type { PlatformSettingWire } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';

/** Fixed 8-state deterministic scenario catalog mirroring FE & backend contract states. */
export const SETTINGS_GENERAL_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: [
    {
      id: '99000000-0000-4000-8000-000000002401',
      key: 'PLATFORM_MAINTENANCE_MODE',
      value: 'false',
      description: 'Global maintenance mode toggle.',
      category: 'System',
      dataType: 'boolean',
    },
    {
      id: '99000000-0000-4000-8000-000000002402',
      key: 'STRIPE_WEBHOOK_SECRET',
      value: '',
      description: 'Write-only webhook signing secret.',
      category: 'Integrations',
      dataType: 'string',
    },
  ] satisfies PlatformSettingWire[],
  EMPTY: [] satisfies PlatformSettingWire[],
  VALIDATION_ERROR: { statusCode: 400, errorCode: 'SETTINGS.VALUE.INVALID' },
  UNAUTHORIZED: { statusCode: 401, errorCode: 'SETTINGS.AUTH.REQUIRED' },
  FORBIDDEN: { statusCode: 403, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: 404, errorCode: 'SETTINGS.RECORD.NOT_FOUND' },
  CONFLICT: { statusCode: 409, errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH' },
  SERVER_500: { statusCode: 500, errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR' },
} as const);
