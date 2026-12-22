import { describe, expect, it } from 'vitest';

import {
  ATTENDANCE_TABLE_HEADERS,
  ATTENDANCE_TABS,
} from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking_shared.constants';
import {
  ManagerAttendanceTrackingDisplayValue,
  ManagerAttendanceTrackingFormatCurrency,
  ManagerAttendanceTrackingFormatDuration,
  ManagerAttendanceTrackingFormatMonthYear as formatAttendanceMonthYear,
  ManagerAttendanceTrackingFormatTime as formatTime,
  ManagerAttendanceTrackingMaskSensitiveData,
} from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingFormatters';

describe('ManagerAttendanceTrackingFormatters & constants', () => {
  it('renders missing display values with an en dash while preserving 0 and false', () => {
    expect(ManagerAttendanceTrackingDisplayValue(null)).toBe('—');
    expect(ManagerAttendanceTrackingDisplayValue(undefined)).toBe('—');
    expect(ManagerAttendanceTrackingDisplayValue('')).toBe('—');
    expect(ManagerAttendanceTrackingDisplayValue(0)).toBe('0');
    expect(ManagerAttendanceTrackingDisplayValue(false)).toBe('False');
  });

  it('keeps the documented attendance table contract aligned with nine columns', () => {
    expect(ATTENDANCE_TABLE_HEADERS).toHaveLength(9);
    expect(ATTENDANCE_TABLE_HEADERS).toContain('Check Out');
    expect(ATTENDANCE_TABLE_HEADERS).toContain('Method');
  });

  it('formats attendance times safely including HH:mm:ss without invalid dates', () => {
    expect(formatTime(undefined)).toBe('—');
    expect(formatTime('06:30')).not.toBe('Invalid Date');
    expect(formatTime('06:30:15')).toMatch(/6:30|06:30/);
    expect(formatAttendanceMonthYear('2026-01-15', 'en-US')).toMatch(/January 2026/i);
  });

  it('formats minor-unit currencies accurately for 0-, 2-, and 3-decimal ISO codes', () => {
    expect(ManagerAttendanceTrackingFormatCurrency(9999, 'INR', 'en-IN')).toContain('99.99');
    expect(ManagerAttendanceTrackingFormatCurrency(500, 'JPY', 'ja-JP')).toContain('500');
    expect(ManagerAttendanceTrackingFormatCurrency(12345, 'KWD', 'en-US')).toContain('12.345');
  });

  it('masks sensitive phone and email values and formats duration safely', () => {
    expect(ManagerAttendanceTrackingMaskSensitiveData('9876543210', 'phone')).toBe('98****3210');
    expect(ManagerAttendanceTrackingMaskSensitiveData('rahul@example.com', 'email')).toBe('ra***@example.com');
    expect(ManagerAttendanceTrackingFormatDuration(0)).toBe('—');
    expect(ManagerAttendanceTrackingFormatDuration(90)).toBe('1h 30m');
    expect(ManagerAttendanceTrackingFormatDuration(120)).toBe('2h');
  });

  it('exposes the complete documented attendance tab set', () => {
    expect(ATTENDANCE_TABS).toEqual(['Member Attendance', 'Trainer Attendance', 'Staff Attendance', 'Daily Attendance Report']);
  });
});
