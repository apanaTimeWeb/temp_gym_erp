// RESPONSIBILITY: Unit tests for EnvSchema defaults, production security invariants, and 1:1 parity with backend/.env.example (Rule 13).

import fs from 'node:fs';
import path from 'node:path';

import { EnvSchema, validateEnv } from '@/core/config/env.schema';

function baseRawEnv(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    NODE_ENV: 'test',
    CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
    MASTER_DB_HOST: '127.0.0.1',
    MASTER_DB_USERNAME: 'postgres',
    MASTER_DB_PASSWORD: 'test-password',
    MASTER_DB_NAME: 'smart_gym_master',
    TENANT_DB_HOST: '127.0.0.1',
    TENANT_DB_USERNAME: 'postgres',
    TENANT_DB_PASSWORD: 'test-password',
    REDIS_ENABLED: 'false',
    REDIS_URL: 'redis://127.0.0.1:6379',
    JWT_ACCESS_SECRET: 'a'.repeat(32),
    JWT_REFRESH_SECRET: 'b'.repeat(32),
    ENCRYPTION_KEY_BASE64: Buffer.alloc(32, 1).toString('base64'),
    S3_BUCKET: 'gym-erp-private-assets',
    ACTIVE_LANGUAGES: 'en,hi',
    ...overrides,
  };
}

describe('env.schema', () => {
  it('defaults LOCAL_STORAGE_FALLBACK_ENABLED and workers to false', () => {
    const env = validateEnv(baseRawEnv());
    expect(env.LOCAL_STORAGE_FALLBACK_ENABLED).toBe(false);
    expect(env.OUTBOX_WORKER_ENABLED).toBe(false);
    expect(env.SAAS_RENEWAL_WORKER_ENABLED).toBe(false);
    expect(env.TENANT_AUTO_PROVISION_DB).toBe(false);
    expect(env.SMTP_PORT).toBe(587);
  });

  it('rejects LOCAL_STORAGE_FALLBACK_ENABLED=true and plaintext SMTP auth in production', () => {
    expect(() =>
      validateEnv(
        baseRawEnv({
          NODE_ENV: 'production',
          REDIS_ENABLED: 'true',
          REDIS_URL: 'rediss://redis.internal:6379',
          LOCAL_STORAGE_FALLBACK_ENABLED: 'true',
        }),
      ),
    ).toThrow('LOCAL_STORAGE_FALLBACK_ENABLED must be false in production');

    expect(() =>
      validateEnv(
        baseRawEnv({
          NODE_ENV: 'production',
          REDIS_ENABLED: 'true',
          REDIS_URL: 'rediss://redis.internal:6379',
          SMTP_HOST: 'smtp.internal',
          SMTP_USER: 'mailer',
          SMTP_PASS: 'secret',
          SMTP_SECURE: 'false',
        }),
      ),
    ).toThrow('SMTP_SECURE must be true');
  });

  it('accepts TLS SMTP auth in production when REDIS_URL uses rediss://', () => {
    const env = validateEnv(
      baseRawEnv({
        NODE_ENV: 'production',
        REDIS_ENABLED: 'true',
        REDIS_URL: 'rediss://redis.internal:6379',
        SMTP_HOST: 'smtp.internal',
        SMTP_USER: 'mailer',
        SMTP_PASS: 'secret',
        SMTP_SECURE: 'true',
      }),
    );
    expect(env.SMTP_SECURE).toBe(true);
    expect(env.LOCAL_STORAGE_FALLBACK_ENABLED).toBe(false);
  });

  it('maintains 1:1 key parity with backend/.env.example', () => {
    const examplePath = path.resolve(process.cwd(), '.env.example');
    const lines = fs.readFileSync(examplePath, 'utf8').split(/\r?\n/);
    const exampleKeys = new Set(
      lines
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#') && line.includes('='))
        .map((line) => line.slice(0, line.indexOf('=')).trim()),
    );
    const schemaKeys = Object.keys(EnvSchema.shape);
    for (const key of schemaKeys) {
      expect(exampleKeys.has(key)).toBe(true);
    }
    for (const key of exampleKeys) {
      expect(schemaKeys.includes(key)).toBe(true);
    }
  });
});
