// RESPONSIBILITY: Pure defaults, URL safety validator, and sanitization helpers with ZERO ORM imports (Rules 34, 46, 71).
// FLOW: DTOs/Mappers/Services -> pure domain helpers.

import { isIP } from 'node:net';

import {
  BUSINESS_SETTINGS_DEFAULT_LANGUAGE,
  BUSINESS_SETTINGS_DEFAULT_TIMEZONE,
  BUSINESS_SETTINGS_WEEKDAYS,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';

import type {
  ManagerAllSettingsWire,
  ManagerOperatingHoursDayWire,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';

/** Builds honest empty/zero defaults when no settings row has been persisted yet (zero fake gym data). */
export function buildDefaultBusinessSettings(
  businessTimezone: string = BUSINESS_SETTINGS_DEFAULT_TIMEZONE,
): ManagerAllSettingsWire {
  const operatingHours: ManagerOperatingHoursDayWire[] = BUSINESS_SETTINGS_WEEKDAYS.map((day) => ({
    day,
    isOpen: false,
    openTime: '',
    closeTime: '',
  }));

  return {
    preferences: {
      language: BUSINESS_SETTINGS_DEFAULT_LANGUAGE,
      timezone: businessTimezone || BUSINESS_SETTINGS_DEFAULT_TIMEZONE,
      pushNotificationsEnabled: false,
      emailDailyReports: false,
    },
    gymProfile: {
      gymName: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      phone: '',
      email: '',
    },
    operatingHours,
    membershipSettings: {
      gracePeriodDays: 0,
      autoSuspendOnExpiry: false,
      autoSuspendAfterDays: 0,
      allowFreeze: false,
      maxFreezeDaysPerYear: 0,
      reminderDaysBefore: 0,
    },
    notificationTemplates: [],
  };
}

const BLOCKED_SETTINGS_HOSTS = new Set(['localhost', 'localhost.localdomain', 'metadata.google.internal']);

function isPrivateSettingsIpv4(a: number, b: number): boolean {
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19)) || (a === 192 && b === 0) || a >= 224
  );
}

function isBlockedSettingsHost(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/\.+$/, '');
  if (!host || BLOCKED_SETTINGS_HOSTS.has(host) || host.endsWith('.local') || host.endsWith('.internal')) return true;
  const bare = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  const ver = isIP(bare);
  if (ver === 4) {
    const [a = -1, b = -1] = bare.split('.').map(Number);
    return isPrivateSettingsIpv4(a, b);
  }
  if (ver === 6) {
    let normalized = bare.split('%')[0]?.toLowerCase() ?? '';
    const lastColon = normalized.lastIndexOf(':');
    if (lastColon !== -1 && normalized.slice(lastColon + 1).includes('.')) {
      const octets = normalized.slice(lastColon + 1).split('.').map(Number);
      if (octets.length !== 4 || octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) return true;
      const h1 = ((octets[0] ?? 0) << 8) | (octets[1] ?? 0);
      const h2 = ((octets[2] ?? 0) << 8) | (octets[3] ?? 0);
      normalized = `${normalized.slice(0, lastColon + 1)}${h1.toString(16)}:${h2.toString(16)}`;
    }
    const parts = normalized.split('::');
    if (parts.length > 2) return true;
    const left = parts[0] ? parts[0].split(':') : [];
    const right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
    const missing = 8 - left.length - right.length;
    if (parts.length === 1 && missing !== 0) return true;
    if (parts.length === 2 && missing < 0) return true;
    const full = parts.length === 2 ? [...left, ...Array<string>(missing).fill('0'), ...right] : left;
    const g = full.map((seg) => Number.parseInt(seg || '0', 16));
    if (g.length !== 8 || g.some((v) => Number.isNaN(v))) return true;
    if (g.every((v) => v === 0) || (g.slice(0, 7).every((v) => v === 0) && g[7] === 1)) return true;
    if (((g[0] ?? 0) & 0xfe00) === 0xfc00 || ((g[0] ?? 0) & 0xffc0) === 0xfe80 || ((g[0] ?? 0) & 0xff00) === 0xff00) return true;
    if (g[0] === 0x0064 && g[1] === 0xff9b && g[2] === 1) return true;
    const mapped = g.slice(0, 5).every((v) => v === 0) && (g[5] === 0xffff || g[5] === 0);
    const v4Translated = g.slice(0, 4).every((v) => v === 0) && g[4] === 0xffff && g[5] === 0;
    const nat64 = g[0] === 0x0064 && g[1] === 0xff9b && g.slice(2, 6).every((v) => v === 0);
    if (mapped || v4Translated || nat64) return isPrivateSettingsIpv4(((g[6] ?? 0) >> 8) & 0xff, (g[6] ?? 0) & 0xff);
    if (g[0] === 0x2002) return isPrivateSettingsIpv4(((g[1] ?? 0) >> 8) & 0xff, (g[1] ?? 0) & 0xff);
  }
  return false;
}

/** Rejects XSS URI schemes, embedded userinfo, and SSRF targets; permits blank strings or public http(s) URLs only. */
export function isSafeOptionalHttpUrl(value: string | undefined): boolean {
  if (value === undefined) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if ([...trimmed].some((ch) => ch.charCodeAt(0) <= 0x20 || ch.charCodeAt(0) === 0x7f)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (parsed.username !== '' || parsed.password !== '') return false;
    return !isBlockedSettingsHost(parsed.hostname);
  } catch {
    return false;
  }
}

/** Safe record narrowing helper avoiding unsafe type assertions. */
export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
