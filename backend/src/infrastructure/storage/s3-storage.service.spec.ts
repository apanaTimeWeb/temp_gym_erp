// RESPONSIBILITY: Unit tests for S3StorageService production local-fallback block, path traversal / prefix guards, error preservation, and presigned key hygiene.

import fs from 'node:fs/promises';

import { HttpStatus, InternalServerErrorException } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { S3StorageService } from '@/infrastructure/storage/s3-storage.service';

import type { AppConfigService } from '@/core/config/app-config.service';

const mockS3Send = jest.fn();

jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({ send: mockS3Send })),
  PutObjectCommand: jest.fn().mockImplementation((input: unknown) => input),
  GetObjectCommand: jest.fn().mockImplementation((input: unknown) => input),
}));

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn().mockResolvedValue('https://s3.example.test/signed'),
}));

function buildConfig(overrides: {
  isProd?: boolean;
  accessKey?: string;
  secretKey?: string;
  localFallback?: boolean;
} = {}): AppConfigService {
  const values: Record<string, unknown> = {
    S3_BUCKET: 'sg-private',
    S3_ENDPOINT: '',
    S3_REGION: 'ap-south-1',
    S3_ACCESS_KEY_ID: overrides.accessKey ?? '',
    S3_SECRET_ACCESS_KEY: overrides.secretKey ?? '',
    S3_SIGNED_URL_TTL_SECONDS: 900,
    LOCAL_STORAGE_FALLBACK_ENABLED: overrides.localFallback ?? true,
  };
  return {
    get: jest.fn((key: string) => values[key]),
    isProduction: jest.fn(() => Boolean(overrides.isProd)),
  } as unknown as AppConfigService;
}

describe('S3StorageService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('refuses local disk fallback in production even when LOCAL_STORAGE_FALLBACK_ENABLED is true', async () => {
    const writeSpy = jest.spyOn(fs, 'writeFile').mockResolvedValue(undefined);
    mockS3Send.mockResolvedValueOnce({});
    const svc = new S3StorageService(buildConfig({ isProd: true, localFallback: true }));

    await svc.putBuffer('tenants/t1/doc.pdf', Buffer.from('ok'), 'application/pdf');
    expect(writeSpy).not.toHaveBeenCalled();
    expect(mockS3Send).toHaveBeenCalledTimes(1);
  });

  it('blocks path traversal and Windows drive/ADS characters in local fallback without losing error contract', async () => {
    const writeSpy = jest.spyOn(fs, 'writeFile').mockResolvedValue(undefined);
    const svc = new S3StorageService(buildConfig({ isProd: false, localFallback: true }));

    for (const badKey of ['../etc/passwd', 'a/../../secret', 'C:/windows/win.ini', 'a/b:stream']) {
      let caught: unknown;
      try {
        await svc.putBuffer(badKey, Buffer.from('x'), 'text/plain');
      } catch (err: unknown) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(InternalServerErrorException);
      const body = (caught as InternalServerErrorException).getResponse() as Record<string, unknown>;
      expect(body['statusCode']).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(body['error']).toBe(ERROR_CATEGORIES.INTERNAL_SERVER_ERROR);
      expect(body['errorCode']).toBe(CORE_ERROR_CODES.INFRA_STORAGE_FAILED);
      expect(body['message']).toBe('Invalid storage object key.');
    }
    expect(writeSpy).not.toHaveBeenCalled();
  });

  it('persists and reads valid object keys in non-prod local fallback', async () => {
    const mkdirSpy = jest.spyOn(fs, 'mkdir').mockResolvedValue(undefined);
    const writeSpy = jest.spyOn(fs, 'writeFile').mockResolvedValue(undefined);
    const readSpy = jest.spyOn(fs, 'readFile').mockResolvedValue(Buffer.from('hello'));
    const svc = new S3StorageService(buildConfig({ isProd: false, localFallback: true }));

    await svc.putBuffer('tenants/gym1/avatar.webp', Buffer.from('hello'), 'image/webp');
    const out = await svc.getBuffer('tenants/gym1/avatar.webp');

    expect(mkdirSpy).toHaveBeenCalledTimes(1);
    expect(writeSpy).toHaveBeenCalledTimes(1);
    expect(readSpy).toHaveBeenCalledTimes(1);
    expect(out.toString('utf8')).toBe('hello');
  });

  it('rejects unsafe presigned upload prefixes and sanitizes extensions', async () => {
    const svc = new S3StorageService(buildConfig({ accessKey: 'ak', secretKey: 'sk', localFallback: false }));

    await expect(svc.createPresignedUploadUrl('tenants/../evil', 'image/webp', 'webp')).rejects.toThrow(
      'Invalid storage object prefix.',
    );

    const target = await svc.createPresignedUploadUrl('/tenants/gym1/uploads/', 'image/webp', '.w$e@bp');
    expect(target.objectKey).toMatch(/^tenants\/gym1\/uploads\/[0-9a-f-]{36}\.webp$/);
    expect(target.uploadUrl).toBe('https://s3.example.test/signed');
  });
});
