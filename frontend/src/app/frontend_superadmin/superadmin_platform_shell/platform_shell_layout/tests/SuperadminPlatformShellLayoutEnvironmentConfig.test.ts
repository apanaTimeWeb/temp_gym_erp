import { afterEach, describe, expect, it, vi } from 'vitest';

const originalWsUrl = process.env.NEXT_PUBLIC_SUPERADMIN_WS_URL;

afterEach(() => {
  vi.resetModules();
  if (originalWsUrl === undefined) delete process.env.NEXT_PUBLIC_SUPERADMIN_WS_URL;
  else process.env.NEXT_PUBLIC_SUPERADMIN_WS_URL = originalWsUrl;
});

describe('SuperadminPlatformShellLayoutEnvironmentConfig', () => {
  it('accepts valid wss URLs and rejects embedded credentials, fragments, or unsupported protocols', async () => {
    process.env.NEXT_PUBLIC_SUPERADMIN_WS_URL = 'wss://realtime.example.test';
    const valid = await import('@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/config/superadmin_platform_shell_layout_environment_config');
    expect(valid.SuperadminPlatformShellLayoutEnvironmentConfig.websocketUrl).toBe('wss://realtime.example.test');

    for (const invalidUrl of [
      'wss://user:pass@realtime.example.test',
      'wss://realtime.example.test#frag',
      'ftp://realtime.example.test',
    ]) {
      vi.resetModules();
      process.env.NEXT_PUBLIC_SUPERADMIN_WS_URL = invalidUrl;
      const invalid = await import('@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/config/superadmin_platform_shell_layout_environment_config');
      expect(invalid.SuperadminPlatformShellLayoutEnvironmentConfig.websocketUrl).toBeUndefined();
    }
  });
});
