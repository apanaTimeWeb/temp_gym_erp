// RESPONSIBILITY: Contract & DI isolation tests for controllers, RBAC, DTOs, SSRF safety, and 8-state envelopes.
// FLOW: Jest -> isolated NestJS TestingModule + class-validator strict whitelist/forbidNonWhitelisted checks.

import 'reflect-metadata';

import { HttpStatus } from '@nestjs/common';
import { HEADERS_METADATA } from '@nestjs/common/constants';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { IDEMPOTENT_METADATA_KEY } from '@/core/decorators/idempotent.decorator';
import { ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';

import { AdminSettingsManagementCommandController } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-controllers/admin-settings-management-command.controller';
import { AdminSettingsManagementQueryController } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-controllers/admin-settings-management-query.controller';
import { AdminSettingsUpdateDto } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-dto/admin-settings-management-request.dto';
import { AdminSettingsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-exceptions/admin-settings-management.exceptions';
import {
  isSafeAppStoreUrl,
  isSafeWebhookUrl,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-services/admin-settings-management-security.utils';
import { ADMIN_SETTINGS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-tests/fixtures/admin-settings-management-mock-scenarios';
import { createSettingsManagementTestModule } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-tests/harness/settings-management.harness';

import type { Response } from 'express';

describe('SettingsManagement contract & isolation', () => {
  it('compiles standalone NestJS module with zero sibling imports and enforces ADMIN RBAC + Idempotent metadata', async () => {
    const { moduleRef } = await createSettingsManagementTestModule();
    const queryCtrl = moduleRef.get(AdminSettingsManagementQueryController);
    const cmdCtrl = moduleRef.get(AdminSettingsManagementCommandController);

    expect(Reflect.getMetadata(ROLES_METADATA_KEY, AdminSettingsManagementQueryController)).toEqual([UserRole.ADMIN]);
    expect(Reflect.getMetadata(ROLES_METADATA_KEY, AdminSettingsManagementCommandController)).toEqual([UserRole.ADMIN]);
    expect(Reflect.getMetadata(HEADERS_METADATA, queryCtrl.fetchSettings)).toEqual([{ name: 'Cache-Control', value: 'no-store' }]);
    expect(Reflect.getMetadata(HEADERS_METADATA, queryCtrl.fetchRolesPermissions)).toEqual([{ name: 'Cache-Control', value: 'no-store' }]);
    expect(Reflect.getMetadata(IDEMPOTENT_METADATA_KEY, cmdCtrl.updateSettings)).toBe(true);

    const mockRes = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    await expect(queryCtrl.fetchSettings(undefined, {})).rejects.toThrow(AdminSettingsUnauthenticatedException);
    await expect(queryCtrl.fetchRolesPermissions(undefined, {})).rejects.toThrow(AdminSettingsUnauthenticatedException);
    await expect(cmdCtrl.updateSettings(undefined, {}, undefined, undefined, mockRes)).rejects.toThrow(
      AdminSettingsUnauthenticatedException,
    );
    await moduleRef.close();
  });

  it('rejects general.twoFactorAuth, unknown keys, invalid bounds, and unsafe URLs', async () => {
    const valid = plainToInstance(AdminSettingsUpdateDto, {
      profile: { gymName: 'Fit Club', phone: '9876543210', email: 'fit@example.com' },
      gst: { taxRate: '18', stateCode: '27', gstNumber: '27AABCU9603R1ZX' },
      general: { timezone: 'Asia/Kolkata', language: 'en', sessionTimeoutMinutes: 60 },
      integration: {
        appStoreLink: 'https://apps.apple.com/in/app/example',
        webhookUrl: 'https://hooks.example.com/events',
      },
    });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const twoFactorAttempt = plainToInstance(AdminSettingsUpdateDto, {
      general: { twoFactorAuth: true },
    });
    expect(await validate(twoFactorAttempt, { whitelist: true, forbidNonWhitelisted: true })).not.toHaveLength(0);

    const badClientTenant = plainToInstance(AdminSettingsUpdateDto, {
      gymId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    });
    expect(await validate(badClientTenant, { whitelist: true, forbidNonWhitelisted: true })).not.toHaveLength(0);

    const badBounds = plainToInstance(AdminSettingsUpdateDto, {
      notifications: { expiryReminderDays: 99 },
      gst: { taxRate: '15', stateCode: '99' },
      payment: { receiptPrefix: 'TOOLONGPREFIX' },
      general: { sessionTimeoutMinutes: 5, dataRetentionMonths: 200 },
    });
    const errors = await validate(badBounds, { whitelist: true, forbidNonWhitelisted: true });
    expect(errors.length).toBeGreaterThanOrEqual(4);
  });

  it('enforces strict HTTPS app-store and SSRF-safe webhook URL validation', () => {
    expect(isSafeAppStoreUrl('')).toBe(true);
    expect(isSafeAppStoreUrl('https://apps.apple.com/app/test')).toBe(true);
    expect(isSafeAppStoreUrl('http://apps.apple.com/app/test')).toBe(false);
    expect(isSafeAppStoreUrl('https://user:pass@apps.apple.com/app/test')).toBe(false);

    expect(isSafeWebhookUrl('https://hooks.gym-example.com/webhook')).toBe(true);
    expect(isSafeWebhookUrl('http://hooks.gym-example.com/webhook')).toBe(false);
    expect(isSafeWebhookUrl('https://localhost/webhook')).toBe(false);
    expect(isSafeWebhookUrl('https://127.0.0.1/webhook')).toBe(false);
    expect(isSafeWebhookUrl('https://169.254.169.254/latest/meta-data')).toBe(false);
    expect(isSafeWebhookUrl('https://metadata.google.internal/computeMetadata')).toBe(false);
    expect(isSafeWebhookUrl('https://10.0.0.5/internal')).toBe(false);
  });

  it('ships complete 8-state canonical envelope catalog with HttpStatus parity', () => {
    expect(Object.keys(ADMIN_SETTINGS_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
    expect(ADMIN_SETTINGS_MOCK_SCENARIOS.VALIDATION_ERROR.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(ADMIN_SETTINGS_MOCK_SCENARIOS.ACTIVE.body.data.integration.apiKey).toBe('••••••••1234');
  });
});
