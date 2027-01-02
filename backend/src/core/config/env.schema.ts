// RESPONSIBILITY: Validates all backend runtime & CLI environment variables at startup using Zod (Rule 13).
// FLOW: process.env -> validateEnv() -> frozen AppEnv -> AppConfigService (1:1 parity with backend/.env.example).

import { z } from 'zod';

const BooleanStringSchema = z
  .enum(['true', 'false'])
  .default('false')
  .transform((value) => value === 'true');

const CommaListSchema = z
  .string()
  .min(1)
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );

/**
 * Canonical Zod schema matching backend/.env.example 1:1.
 * Note: Zod is explicitly permitted ONLY for centralized env/config validation (Rule 0G-A).
 * Business request DTOs MUST use class-validator.
 */
export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  APP_NAME: z.string().min(1).default('gym-erp-backend'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  API_DEFAULT_VERSION: z.string().min(1).default('1'),
  CORS_ALLOWED_ORIGINS: CommaListSchema,

  MASTER_DB_HOST: z.string().min(1),
  MASTER_DB_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
  MASTER_DB_USERNAME: z.string().min(1),
  MASTER_DB_PASSWORD: z.string().min(1),
  MASTER_DB_NAME: z.string().min(1),
  MASTER_DB_SSL: BooleanStringSchema,
  MASTER_DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
  MASTER_DB_POOL_MIN: z.coerce.number().int().min(0).max(20).default(2),

  TENANT_DB_HOST: z.string().min(1),
  TENANT_DB_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
  TENANT_DB_USERNAME: z.string().min(1),
  TENANT_DB_PASSWORD: z.string().min(1),
  TENANT_DB_SSL: BooleanStringSchema,
  TENANT_DB_POOL_MAX: z.coerce.number().int().min(1).max(20).default(8),
  TENANT_DB_POOL_MIN: z.coerce.number().int().min(0).max(10).default(1),
  TENANT_DB_MAX_ACTIVE_POOLS: z.coerce.number().int().min(1).max(200).default(20),
  TENANT_DB_POOL_IDLE_EVICT_MS: z.coerce.number().int().min(10000).default(300000),

  REDIS_ENABLED: BooleanStringSchema,
  REDIS_URL: z.string().min(1),
  REDIS_TLS_CA_CERT_PATH: z.string().default(''),
  REDIS_KEY_PREFIX: z.string().min(1).default('gym_erp'),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  JWT_REFRESH_EXPIRES_SECONDS: z.coerce.number().int().min(300).default(604800),
  AUTH_DEMO_MODE: BooleanStringSchema,
  AUTH_MAX_FAILED_LOGIN_ATTEMPTS: z.coerce.number().int().min(3).max(10).default(5),
  AUTH_LOCKOUT_DURATION_SECONDS: z.coerce.number().int().min(60).default(900),
  AUTH_COOKIE_DOMAIN: z.string().default(''),
  AUTH_COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('strict'),

  ENCRYPTION_KEY_BASE64: z.string().min(1),
  ENCRYPTION_KEY_VERSION: z.string().min(1).default('v1'),

  S3_REGION: z.string().min(1).default('ap-south-1'),
  S3_BUCKET: z.string().min(1),
  S3_ENDPOINT: z.string().default(''),
  S3_ACCESS_KEY_ID: z.string().default(''),
  S3_SECRET_ACCESS_KEY: z.string().default(''),
  S3_SIGNED_URL_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  S3_EXPORT_URL_TTL_SECONDS: z.coerce.number().int().min(3600).max(604800).default(172800),

  ACTIVE_LANGUAGES: CommaListSchema,
  DEFAULT_LANGUAGE: z.string().min(2).default('en'),
  DEFAULT_BUSINESS_TIMEZONE: z.string().min(1).default('Asia/Kolkata'),
  DEFAULT_CURRENCY: z.string().length(3).default('INR'),

  MIN_SUPPORTED_IOS_VERSION: z.string().min(1).default('1.0.0'),
  MIN_SUPPORTED_ANDROID_VERSION: z.string().min(1).default('1.0.0'),

  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().default(''),
  METRICS_ENABLED: BooleanStringSchema,

  FEATURE_FLAG_CACHE_TTL_SECONDS: z.coerce.number().int().min(5).max(3600).default(60),

  // Optional background worker, provisioning & SMTP integration settings (safe defaults for local/test).
  OUTBOX_WORKER_ENABLED: BooleanStringSchema,
  OUTBOX_WORKER_INTERVAL_MS: z.coerce.number().int().min(1000).max(300000).default(15000),
  SAAS_RENEWAL_WORKER_ENABLED: BooleanStringSchema,
  SAAS_RENEWAL_WORKER_INTERVAL_MS: z.coerce.number().int().min(60000).max(86400000).default(3600000),
  TENANT_AUTO_PROVISION_DB: BooleanStringSchema,
  LOCAL_STORAGE_FALLBACK_ENABLED: BooleanStringSchema,
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_SECURE: BooleanStringSchema,
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  SMTP_FROM: z.string().default('no-reply@smartgym360.local'),
});

/** Strongly typed validated runtime environment object. */
export type AppEnv = z.infer<typeof EnvSchema>;

/**
 * Validates raw environment variables and throws a fatal error listing invalid keys on failure.
 * Never logs raw secret values (Rule 14 & Rule 33).
 *
 * @param raw - Unvalidated environment dictionary (supplied by NestJS ConfigModule).
 * @returns Validated, deeply typed AppEnv object.
 * @throws Error when any required variable is missing, malformed, or violates production invariants.
 */
export function validateEnv(raw: Record<string, unknown>): AppEnv {
  const parsed = EnvSchema.safeParse(raw);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((issue) => issue.path.join('.')).filter(Boolean);
    throw new Error(`Fatal environment configuration failure for keys: ${keys.join(', ')}`);
  }

  const env = parsed.data;
  if (env.NODE_ENV === 'production') {
    if (env.AUTH_DEMO_MODE) {
      throw new Error('Fatal security violation: AUTH_DEMO_MODE must be false in production.');
    }
    if (!env.REDIS_ENABLED) {
      throw new Error('Fatal configuration violation: REDIS_ENABLED must be true in production.');
    }
    if (!env.REDIS_URL.startsWith('rediss://')) {
      throw new Error(
        'Fatal security violation: REDIS_URL must use TLS (rediss://) in production.',
      );
    }
    if (env.LOCAL_STORAGE_FALLBACK_ENABLED) {
      throw new Error(
        'Fatal security violation: LOCAL_STORAGE_FALLBACK_ENABLED must be false in production.',
      );
    }
    if (env.SMTP_HOST.trim() && env.SMTP_USER && env.SMTP_PASS && !env.SMTP_SECURE) {
      throw new Error(
        'Fatal security violation: SMTP_SECURE must be true when SMTP credentials are set in production.',
      );
    }
  }

  return env;
}
