/** UI-only Zod contracts. User-visible messages are supplied by the active locale. */
import { z } from 'zod';

export interface SuperadminPlatformConfigurationFeaturesReleaseNoteValidationMessages {
  versionRequired: string;
  titleRequired: string;
  contentRequired: string;
}

const defaultMessages: SuperadminPlatformConfigurationFeaturesReleaseNoteValidationMessages = {
  versionRequired: 'Version is required',
  titleRequired: 'Title is required',
  contentRequired: 'Content is required',
};

export const RELEASE_NOTE_LIMITS = {
  MAX_VERSION_LENGTH: 32,
  MAX_TITLE_LENGTH: 160,
  MAX_CONTENT_LENGTH: 20_000,
} as const;

export const createSuperadminPlatformConfigurationFeaturesReleaseNoteSchema = (messages: SuperadminPlatformConfigurationFeaturesReleaseNoteValidationMessages = defaultMessages) => z.object({
  version: z.string().trim().min(1, messages.versionRequired).max(RELEASE_NOTE_LIMITS.MAX_VERSION_LENGTH),
  title: z.string().trim().min(1, messages.titleRequired).max(RELEASE_NOTE_LIMITS.MAX_TITLE_LENGTH),
  content: z.string().trim().min(1, messages.contentRequired).max(RELEASE_NOTE_LIMITS.MAX_CONTENT_LENGTH),
});

export const releaseNoteSchema = createSuperadminPlatformConfigurationFeaturesReleaseNoteSchema();
