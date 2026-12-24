// RESPONSIBILITY: Contract tests verifying DTO validation, severity classification, redaction, and 8-state catalog.
// FLOW: Jest -> class-validator / domain helpers / mock catalog.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  classifyAuditSeverity,
  escapeIlikePattern,
  redactAuditObject,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-domain/admin-security-audit-logs-explorer.domain';
import { AuditLogsQueryDto } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-dto/admin-security-audit-logs-explorer.dto';
import { AUDIT_LOGS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-tests/fixtures/admin-security-audit-logs-explorer-mock-scenarios';

describe('security-audit-logs-explorer contract', () => {
  it('validates canonical query DTO bounds and rejects invalid inputs', async () => {
    const ok = plainToInstance(AuditLogsQueryDto, { page: '1', limit: '20', from: '2026-12-01', to: '2026-12-31', format: 'rag' });
    expect(await validate(ok)).toHaveLength(0);

    const bad = plainToInstance(AuditLogsQueryDto, { page: '0', limit: '101', from: '2026/12/01', format: 'csv' });
    expect((await validate(bad)).map((e) => e.property).sort()).toEqual(['format', 'from', 'limit', 'page']);
  });

  it('classifies severities, escapes LIKE wildcards, and redacts bearer tokens', () => {
    expect(classifyAuditSeverity('AUTH.SESSION.REVOKED')).toBe('HIGH');
    expect(classifyAuditSeverity('BRANCH.UPDATED')).toBe('MEDIUM');
    expect(classifyAuditSeverity('REPORT.VIEWED')).toBe('LOW');
    expect(escapeIlikePattern('100%_test\\x')).toBe('%100\\%\\_test\\\\x%');
    expect(redactAuditObject({ header: 'Bearer abc.def.ghi', password: 'pw', safe: 1 })).toEqual({
      header: '[REDACTED]',
      password: '[REDACTED]',
      safe: 1,
    });
  });

  it('covers all 8 required mock scenarios with exact HttpStatus enums', () => {
    expect(Object.keys(AUDIT_LOGS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(AUDIT_LOGS_MOCK_SCENARIOS.ACTIVE.statusCode).toBe(HttpStatus.OK);
    expect(AUDIT_LOGS_MOCK_SCENARIOS.NOT_FOUND.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(AUDIT_LOGS_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(AUDIT_LOGS_MOCK_SCENARIOS.SERVER_500.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(AUDIT_LOGS_MOCK_SCENARIOS.TIMEOUT.statusCode).toBe(HttpStatus.GATEWAY_TIMEOUT);
  });
});
