// RESPONSIBILITY: 8-state offline mock scenario catalog for white-labeling-settings tests (Gate 8).
// FLOW: Unit/contract specs -> WHITE_LABEL_MOCK_SCENARIOS (never imported by production code).

import type { WhiteLabelDomainWire } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-types/superadmin-white-labeling-settings.types';

/** Deterministic 8-state scenario catalog matching FE & backend contracts. */
export const WHITE_LABEL_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: [
    {
      id: '99000000-0000-4000-8000-000000002501',
      gymId: '99000000-0000-4000-8000-000000002591',
      gymName: 'Titan Fitness',
      domain: 'titan.example.test',
      status: 'active',
      sslStatus: 'issued',
      logoUrl: 'https://cdn.example.test/titan.png',
      primaryColor: '#D32F2F',
      createdAt: '2026-12-01T10:00:00.000Z',
    },
  ] satisfies WhiteLabelDomainWire[],
  EMPTY: [] satisfies WhiteLabelDomainWire[],
  VALIDATION_ERROR: { statusCode: 400, errorCode: 'VALIDATION.DTO.FAILED' },
  UNAUTHORIZED: { statusCode: 401, errorCode: 'WHITE_LABEL.AUTH.REQUIRED' },
  FORBIDDEN: { statusCode: 403, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: 404, errorCode: 'WHITE_LABEL.DOMAIN.NOT_FOUND' },
  CONFLICT: { statusCode: 409, errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH' },
  SERVER_500: { statusCode: 500, errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR' },
} as const);
