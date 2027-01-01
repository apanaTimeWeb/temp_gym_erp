import { z } from 'zod';

import { TrainerInfrastructureApiResponseSchema } from '@/app/frontend_trainer/trainer_account/account_security/schemas/TrainerAccountSecurityTrainerInfrastructureApiResponseSchema';

function isSafeHttpPhotoUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** 1:1 Zod schema matching backend GET /api/v1/trainer/trainer_profile/security posture response. */
export const TrainerAccountSecurityPostureSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  mfaEnabled: z.boolean(),
  accountActive: z.boolean(),
  activeSessionCount: z.number().int().nonnegative(),
  passwordLastUpdatedAt: z.string().min(1),
});

export const TrainerAccountSecurityDataSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string(),
  role: z.string(),
  specialization: z.array(z.string()),
  joinedAt: z.string(),
  avatarInitial: z.string(),
  certifications: z.array(z.string()).optional(),
  specialties: z.array(z.string()).optional(),
  emergencyContact: z.object({ name: z.string(), phone: z.string(), relation: z.string() }).optional(),
  bio: z.string().optional(),
  experienceYears: z.number().optional(),
  profilePhotoUrl: z.string().url().refine(isSafeHttpPhotoUrl, 'ERR_PHOTO_URL_PROTOCOL').optional(),
  languagesSpoken: z.array(z.string()).optional(),
});

export const TrainerAccountSecurityTrainerPasswordResponseSchema = TrainerInfrastructureApiResponseSchema(z.null());
