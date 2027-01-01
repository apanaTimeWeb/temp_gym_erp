import { z } from 'zod';

export const FEATURE_METADATA_LIMITS = {
  MAX_NAME_LENGTH: 120,
  MAX_DESCRIPTION_LENGTH: 240,
} as const;

export function createSuperadminPlatformConfigurationFeaturesFeatureMetadataSchema(nameRequiredMessage: string) {
  return z.object({
    name: z.string().trim().min(1, nameRequiredMessage).max(FEATURE_METADATA_LIMITS.MAX_NAME_LENGTH),
    description: z.string().max(FEATURE_METADATA_LIMITS.MAX_DESCRIPTION_LENGTH),
  });
}

export type SuperadminPlatformConfigurationFeaturesFeatureMetadataFormValues = z.infer<ReturnType<typeof createSuperadminPlatformConfigurationFeaturesFeatureMetadataSchema>>;
