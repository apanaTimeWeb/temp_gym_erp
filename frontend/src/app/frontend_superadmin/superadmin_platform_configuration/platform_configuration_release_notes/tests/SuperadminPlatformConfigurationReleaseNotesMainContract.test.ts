import { describe, expect, it } from 'vitest';

import {
  SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API,
  SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_ROUTES,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/config/superadmin_platform_configuration_release_notes.url_config';

describe('platform_configuration_release_notes URL config', () => {
  it('enforces Rule 11 strict 1:1 ownership on /api/v1/superadmin/release-notes', () => {
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API.BASE).toBe('/api/v1/superadmin/release-notes');
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API.NOTE('rn1')).toBe('/api/v1/superadmin/release-notes/rn1');
  });

  it('defines the module route without cross-submodule API leakage', () => {
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_ROUTES.MAIN).toBe(
      '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes',
    );
  });
});
