'use client';

import { useEffect, useRef, useState } from 'react';

import { useSearchParams } from 'next/navigation';

import { getDateRange, serializeSuperadminCustomDateRange } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/utils/SuperadminCommunicationMessagingCenterDateRangeUtils';

import type { DateRangeOption } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/types/superadmin_communication_messaging_center_date_range.types';

interface DateRangeSnapshot {
  syncKey: string;
  range: DateRangeOption;
  customStart: string;
  customEnd: string;
}

/**
 * @description Coordinates URL-synchronized date-range presets and custom bounds for Superadmin Messaging without triggering synchronous setState inside effects.
 * @dependencies Uses Next.js useSearchParams and feature-local date range helpers.
 * @edge-case Preserves manual custom edits while re-syncing cleanly whenever URL query bounds change.
 */
export function useSuperadminCommunicationMessagingCenterDateRangePicker(onRangeChange: (start: string, end: string) => void) {
  const searchParams = useSearchParams();
  const urlStart = searchParams.get('startDate') ?? '';
  const urlEnd = searchParams.get('endDate') ?? '';
  const hasUrlBounds = Boolean(urlStart || urlEnd);
  const syncKey = `${urlStart}|${urlEnd}`;

  const [snapshot, setSnapshot] = useState<DateRangeSnapshot>(() => ({
    syncKey,
    range: hasUrlBounds ? 'custom' : 'this_month',
    customStart: urlStart,
    customEnd: urlEnd,
  }));

  const range: DateRangeOption = snapshot.syncKey === syncKey
    ? snapshot.range
    : (hasUrlBounds ? 'custom' : 'this_month');
  const customStart = snapshot.syncKey === syncKey ? snapshot.customStart : urlStart;
  const customEnd = snapshot.syncKey === syncKey ? snapshot.customEnd : urlEnd;

  const onRangeChangeRef = useRef(onRangeChange);
  useEffect(() => {
    onRangeChangeRef.current = onRangeChange;
  }, [onRangeChange]);

  // EFFECT INTENT: notifies parent query state whenever URL search bounds initialize or change externally.
  useEffect(() => {
    if (hasUrlBounds) {
      onRangeChangeRef.current(urlStart, urlEnd);
      return;
    }
    const initialRange = getDateRange('this_month');
    onRangeChangeRef.current(initialRange.start, initialRange.end);
  }, [hasUrlBounds, urlStart, urlEnd]);

  function handleRangeChange(value: string | number) {
    const next = String(value) as DateRangeOption;
    if (next === 'custom') {
      setSnapshot({ syncKey, range: next, customStart: '', customEnd: '' });
      onRangeChange('', '');
      return;
    }
    setSnapshot({ syncKey, range: next, customStart: '', customEnd: '' });
    if (!['today', 'this_week', 'this_month', 'this_year'].includes(next)) return;
    const nextRange = getDateRange(next);
    onRangeChange(nextRange.start, nextRange.end);
  }

  function handleCustomStartChange(value: string) {
    setSnapshot({ syncKey, range: 'custom', customStart: value, customEnd });
    const nextRange = serializeSuperadminCustomDateRange(value, customEnd);
    onRangeChange(nextRange.start, nextRange.end);
  }

  function handleCustomEndChange(value: string) {
    setSnapshot({ syncKey, range: 'custom', customStart, customEnd: value });
    const nextRange = serializeSuperadminCustomDateRange(customStart, value);
    onRangeChange(nextRange.start, nextRange.end);
  }

  return { range, customStart, customEnd, handleRangeChange, handleCustomStartChange, handleCustomEndChange };
}
