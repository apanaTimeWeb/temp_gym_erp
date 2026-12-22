// RESPONSIBILITY: Resolves canonical Attendance preset date ranges using date-fns without raw millisecond math.
import { endOfMonth, format, startOfMonth, subDays, subMonths } from 'date-fns';

export function resolveManagerAttendanceTrackingPresetDates(range: string, now = new Date()): { startDate?: string; endDate?: string } {
  if (range === 'this_year') {
    const year = now.getFullYear();
    return { startDate: `${year}-01-01`, endDate: `${year}-12-31` };
  }
  if (range === 'this_month') {
    return { startDate: format(startOfMonth(now), 'yyyy-MM-dd'), endDate: format(endOfMonth(now), 'yyyy-MM-dd') };
  }
  if (range === 'last_month') {
    const prevMonth = subMonths(now, 1);
    return { startDate: format(startOfMonth(prevMonth), 'yyyy-MM-dd'), endDate: format(endOfMonth(prevMonth), 'yyyy-MM-dd') };
  }
  if (range === 'last_3_months') {
    return { startDate: format(subDays(now, 90), 'yyyy-MM-dd'), endDate: format(now, 'yyyy-MM-dd') };
  }
  return {};
}
