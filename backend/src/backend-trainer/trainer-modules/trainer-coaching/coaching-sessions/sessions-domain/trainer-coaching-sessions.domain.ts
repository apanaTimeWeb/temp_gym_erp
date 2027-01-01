// RESPONSIBILITY: Pure framework-free date, time, duration, status, and notes helpers for coaching sessions (Rules 46, 56, 71, 95).
// FLOW: Orchestrator / Mapper -> pure domain functions (zero NestJS/TypeORM/HTTP imports).

import { TRAINER_SESSION_BOUNDS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-constants/trainer-coaching-sessions.constants';
import { TrainerSessionInvalidDatetimeException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-exceptions/trainer-coaching-sessions.exceptions';

import type { TrainerSessionWireStatus } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const TIME_12_PATTERN = /^(0?[1-9]|1[0-2]):([0-5]\d)\s?(AM|PM)$/i;

/** Validates real calendar YYYY-MM-DD strings. */
export function isValidSessionDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const parts = value.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (year === undefined || month === undefined || day === undefined) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

/** Parses HH:mm or h:mm AM/PM into UTC hours & minutes. */
export function parseSessionTime(value: string): { hours: number; minutes: number } {
  const trimmed = value.trim();
  const m24 = TIME_24_PATTERN.exec(trimmed);
  if (m24) return { hours: Number(m24[1]), minutes: Number(m24[2]) };
  const m12 = TIME_12_PATTERN.exec(trimmed);
  if (!m12) throw new TrainerSessionInvalidDatetimeException();
  let hours = Number(m12[1]);
  const minutes = Number(m12[2]);
  const meridiem = m12[3]!.toUpperCase();
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return { hours, minutes };
}

/** Computes UTC offset in minutes for an IANA timezone at a given UTC instant. */
function getTimezoneOffsetMinutes(utcDate: Date, timezone: string): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = dtf.formatToParts(utcDate);
  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }
  const hr = map.hour === 24 ? 0 : (map.hour ?? 0);
  const asUtcMs = Date.UTC(map.year ?? 1970, (map.month ?? 1) - 1, map.day ?? 1, hr, map.minute ?? 0, map.second ?? 0);
  return Math.round((asUtcMs - utcDate.getTime()) / 60_000);
}

/** Combines calendar YYYY-MM-DD and local wall-clock time in tenant timezone into UTC Date. */
export function buildScheduledAtUtc(date: string, time: string, timezone: string = 'Asia/Kolkata'): Date {
  if (!isValidSessionDate(date)) throw new TrainerSessionInvalidDatetimeException();
  const { hours, minutes } = parseSessionTime(time);
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const naiveUtc = new Date(`${date}T${hh}:${mm}:00.000Z`);
  if (Number.isNaN(naiveUtc.getTime())) throw new TrainerSessionInvalidDatetimeException();
  const offsetMin = getTimezoneOffsetMinutes(naiveUtc, timezone);
  const adjusted = new Date(naiveUtc.getTime() - offsetMin * 60_000);
  const verifyOffset = getTimezoneOffsetMinutes(adjusted, timezone);
  return verifyOffset === offsetMin ? adjusted : new Date(naiveUtc.getTime() - verifyOffset * 60_000);
}

/** Formats a UTC instant back into tenant-timezone civil YYYY-MM-DD and HH:mm wall-clock strings. */
export function formatInstantInSessionTimezone(
  value: Date | string,
  timezone: string = 'Asia/Kolkata',
): { sessionDate: string; time: string } {
  const dt = value instanceof Date ? value : new Date(value);
  const safe = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const dtf = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  const parts = dtf.formatToParts(safe);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const hh = map.hour === '24' ? '00' : (map.hour ?? '00');
  return {
    sessionDate: `${map.year ?? '1970'}-${map.month ?? '01'}-${map.day ?? '01'}`,
    time: `${hh}:${map.minute ?? '00'}`,
  };
}

/** Parses FE duration labels ('30m', '45 min', etc.) into integer minutes. */
export function parseDurationMinutes(raw?: string): number {
  if (!raw) return TRAINER_SESSION_BOUNDS.DEFAULT_DURATION_MINUTES;
  const match = /^(\d{2})/.exec(raw.trim());
  const mins = match ? Number(match[1]) : TRAINER_SESSION_BOUNDS.DEFAULT_DURATION_MINUTES;
  return mins === 30 || mins === 45 || mins === 60 ? mins : TRAINER_SESSION_BOUNDS.DEFAULT_DURATION_MINUTES;
}

/** Maps DB coach_sess_status_enum value to FE wire label. */
export function toWireSessionStatus(dbStatus: string): TrainerSessionWireStatus {
  const upper = dbStatus.toUpperCase();
  if (upper === 'COMPLETED') return 'Completed';
  if (upper === 'MISSED') return 'No Show';
  return 'Upcoming';
}

/** Formats concise location/room notes safely within PG varchar(500). */
export function formatLocationNotes(location?: string, room?: string): string | null {
  const parts: string[] = [];
  if (location && location.trim().length > 0) parts.push(`Location: ${location.trim()}`);
  if (room && room.trim().length > 0) parts.push(`Room: ${room.trim()}`);
  if (parts.length === 0) return null;
  return parts.join(' | ').slice(0, TRAINER_SESSION_BOUNDS.NOTES_MAX);
}
