// RESPONSIBILITY: Unit tests verifying Zod startup env validation and production security invariants (Rules 13, 33, 101).
// FLOW: Env fixture -> validateEnv() -> asserts parsed defaults and fatal rejections in production.

import { validateEnv } from '@/core/config/env.schema';

const BASE_ENV: Record<string, unknown> = {
  NODE_ENV: 'development',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
  MASTER_DB_HOST: '127.0.0.1',
  MASTER_DB_USERNAME: 'postgres',
  MASTER_DB_PASSWORD: 'secret-placeholder-value',
  MASTER_DB_NAME: 'smart_gym_master',
  TENANT_DB_HOST: '127.0.0.1',
  TENANT_DB_USERNAME: 'postgres',
  TENANT_DB_PASSWORD: 'secret-placeholder-value',
  REDIS_ENABLED: 'false',
  REDIS_URL: 'redis://127.0.0.1:6379',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  AUTH_DEMO_MODE: 'false',
  ENCRYPTION_KEY_BASE64: Buffer.alloc(32, 1).toString('base64'),
  S3_BUCKET: 'test-bucket',
  ACTIVE_LANGUAGES: 'en,hi',
  METRICS_ENABLED: 'true',
};

describe('validateEnv', () => {
  it('parses valid development environment and converts booleans and lists', () => {
    const parsed = validateEnv(BASE_ENV);
    expect(parsed.CORS_ALLOWED_ORIGINS).toEqual(['http://localhost:3000']);
    expect(parsed.ACTIVE_LANGUAGES).toEqual(['en', 'hi']);
    expect(parsed.REDIS_ENABLED).toBe(false);
    expect(parsed.JWT_ACCESS_EXPIRES_SECONDS).toBe(900);
  });

  it('rejects AUTH_DEMO_MODE=true in production', () => {
    expect(() =>
      validateEnv({
        ...BASE_ENV,
        NODE_ENV: 'production',
        REDIS_ENABLED: 'true',
        REDIS_URL: 'rediss://redis.internal:6380',
        AUTH_DEMO_MODE: 'true',
      }),
    ).toThrow(/AUTH_DEMO_MODE/);
  });

  it('rejects REDIS_ENABLED=false or plaintext redis:// in production', () => {
    expect(() =>
      validateEnv({ ...BASE_ENV, NODE_ENV: 'production', REDIS_ENABLED: 'false' }),
    ).toThrow(/REDIS_ENABLED/);

    expect(() =>
      validateEnv({
        ...BASE_ENV,
        NODE_ENV: 'production',
        REDIS_ENABLED: 'true',
        REDIS_URL: 'redis://redis.internal:6379',
      }),
    ).toThrow(/rediss:\/\//);
  });
});
