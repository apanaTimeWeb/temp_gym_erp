/**
 * Centralized environment configuration validated with Zod (Rule 60).
 * Validates and provides access to public runtime environment variables.
 */
import { z } from 'zod';

const BooleanFlagSchema = z.enum(['true', 'false']);

const EnvSchema = z.object({
  NODE_ENV: z.string().min(1),
  NEXT_PUBLIC_API_URL: z.string().url(),
  NEXT_PUBLIC_AUTH_DEMO_MODE: BooleanFlagSchema,
  NEXT_PUBLIC_API_DEMO_MODE: BooleanFlagSchema,
  NEXT_PUBLIC_LANDING_FACEBOOK_URL: z.string(),
  NEXT_PUBLIC_LANDING_INSTAGRAM_URL: z.string(),
  NEXT_PUBLIC_LANDING_X_URL: z.string(),
  NEXT_PUBLIC_LANDING_YOUTUBE_URL: z.string(),
  NEXT_PUBLIC_LANDING_EMAIL: z.string(),
  NEXT_PUBLIC_LANDING_PHONE: z.string(),
  NEXT_PUBLIC_LANDING_ADDRESS: z.string(),
  NEXT_PUBLIC_GYM_NAME: z.string().min(1),
  NEXT_PUBLIC_GYM_PHONE: z.string().min(1),
});

export type AppEnv = z.infer<typeof EnvSchema>;

const rawEnv = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
  NEXT_PUBLIC_AUTH_DEMO_MODE: process.env.NEXT_PUBLIC_AUTH_DEMO_MODE ?? 'false',
  NEXT_PUBLIC_API_DEMO_MODE: process.env.NEXT_PUBLIC_API_DEMO_MODE ?? 'false',
  NEXT_PUBLIC_LANDING_FACEBOOK_URL: process.env.NEXT_PUBLIC_LANDING_FACEBOOK_URL || '',
  NEXT_PUBLIC_LANDING_INSTAGRAM_URL: process.env.NEXT_PUBLIC_LANDING_INSTAGRAM_URL || '',
  NEXT_PUBLIC_LANDING_X_URL: process.env.NEXT_PUBLIC_LANDING_X_URL || '',
  NEXT_PUBLIC_LANDING_YOUTUBE_URL: process.env.NEXT_PUBLIC_LANDING_YOUTUBE_URL || '',
  NEXT_PUBLIC_LANDING_EMAIL: process.env.NEXT_PUBLIC_LANDING_EMAIL || '',
  NEXT_PUBLIC_LANDING_PHONE: process.env.NEXT_PUBLIC_LANDING_PHONE || '',
  NEXT_PUBLIC_LANDING_ADDRESS: process.env.NEXT_PUBLIC_LANDING_ADDRESS || '',
  NEXT_PUBLIC_GYM_NAME: process.env.NEXT_PUBLIC_GYM_NAME || 'Gym ERP',
  NEXT_PUBLIC_GYM_PHONE: process.env.NEXT_PUBLIC_GYM_PHONE || '+1 (555) 000-0000',
};

const parsedEnv = EnvSchema.safeParse(rawEnv);

if (!parsedEnv.success) {
  const invalidKeys = parsedEnv.error.issues.map((issue) => issue.path.join('.')).filter(Boolean);
  throw new Error(`Invalid environment configuration for: ${invalidKeys.join(', ')}`);
}

export const env: Readonly<AppEnv> = Object.freeze(parsedEnv.data);

export default env;

