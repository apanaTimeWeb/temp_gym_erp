// RESPONSIBILITY: Unit tests for TenantDatabaseProvisionerService identifier validation, error contract, production drop guard, and 42P04 race idempotency.

import { BadRequestException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { TenantDatabaseProvisionerService } from '@/infrastructure/database/tenant-database-provisioner.service';

import type { AppConfigService } from '@/core/config/app-config.service';

const mockQuery = jest.fn();
const mockConnect = jest.fn().mockResolvedValue(undefined);
const mockEnd = jest.fn().mockResolvedValue(undefined);

jest.mock('pg', () => ({
  Client: jest.fn().mockImplementation(() => ({
    connect: mockConnect,
    query: mockQuery,
    end: mockEnd,
  })),
}));

const mockInitialize = jest.fn().mockResolvedValue(undefined);
const mockRunMigrations = jest.fn().mockResolvedValue([{ name: 'InitTenant1766000000000' }]);
const mockDestroy = jest.fn().mockResolvedValue(undefined);

jest.mock('typeorm', () => ({
  DataSource: jest.fn().mockImplementation(() => ({
    isInitialized: true,
    initialize: mockInitialize,
    runMigrations: mockRunMigrations,
    destroy: mockDestroy,
  })),
}));

function buildConfig(overrides: { isProd?: boolean } = {}): AppConfigService {
  const values: Record<string, unknown> = {
    TENANT_AUTO_PROVISION_DB: true,
    TENANT_DB_HOST: '127.0.0.1',
    TENANT_DB_PORT: 5432,
    TENANT_DB_USERNAME: 'postgres',
    TENANT_DB_PASSWORD: 'secret',
    TENANT_DB_SSL: false,
  };
  return {
    get: jest.fn((key: string) => values[key]),
    isProduction: jest.fn(() => Boolean(overrides.isProd)),
  } as unknown as AppConfigService;
}

describe('TenantDatabaseProvisionerService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects invalid dbName with HttpStatus.BAD_REQUEST and ERROR_CATEGORIES.VALIDATION_ERROR', async () => {
    const svc = new TenantDatabaseProvisionerService(buildConfig());
    let caught: unknown;
    try {
      await svc.provisionDatabase('bad; DROP TABLE users;');
    } catch (err: unknown) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(BadRequestException);
    const body = (caught as BadRequestException).getResponse() as Record<string, unknown>;
    expect(body['statusCode']).toBe(HttpStatus.BAD_REQUEST);
    expect(body['error']).toBe(ERROR_CATEGORIES.VALIDATION_ERROR);
    expect(body['errorCode']).toBe('TENANT.DB_NAME.INVALID');
    expect(mockConnect).not.toHaveBeenCalled();
  });

  it('treats concurrent PG 42P04 duplicate_database as idempotent and still runs migrations', async () => {
    mockQuery
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockRejectedValueOnce(Object.assign(new Error('already exists'), { code: '42P04' }));

    const svc = new TenantDatabaseProvisionerService(buildConfig());
    const result = await svc.provisionDatabase('sg_tenant_alpha');

    expect(result).toEqual({
      dbName: 'sg_tenant_alpha',
      createdDatabase: false,
      migrationsExecuted: 1,
      migrationNames: ['InitTenant1766000000000'],
    });
    expect(mockEnd).toHaveBeenCalledTimes(1);
    expect(mockRunMigrations).toHaveBeenCalledWith({ transaction: 'each' });
    expect(mockDestroy).toHaveBeenCalledTimes(1);
  });

  it('rethrows unexpected database errors during CREATE DATABASE and still closes admin client', async () => {
    mockQuery
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockRejectedValueOnce(Object.assign(new Error('permission denied'), { code: '42501' }));

    const svc = new TenantDatabaseProvisionerService(buildConfig());
    await expect(svc.provisionDatabase('sg_tenant_beta')).rejects.toThrow('permission denied');
    expect(mockEnd).toHaveBeenCalledTimes(1);
    expect(mockInitialize).not.toHaveBeenCalled();
  });

  it('refuses dropTestDatabase in production and for non-sg_test_* database names', async () => {
    const prodSvc = new TenantDatabaseProvisionerService(buildConfig({ isProd: true }));
    await expect(prodSvc.dropTestDatabase('sg_test_demo')).rejects.toThrow('forbidden in production');

    const devSvc = new TenantDatabaseProvisionerService(buildConfig({ isProd: false }));
    await expect(devSvc.dropTestDatabase('prod_tenant_main')).rejects.toThrow('sg_test_');
    expect(mockConnect).not.toHaveBeenCalled();
  });
});
