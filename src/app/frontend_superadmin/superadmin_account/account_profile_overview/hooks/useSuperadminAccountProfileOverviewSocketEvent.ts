'use client';

// RESPONSIBILITY: Subscribes account_profile_overview to centralized WebSocket events with automatic unmount cleanup.
// DATA FLOW: @/lib/socket → useSuperadminAccountProfileOverviewSocketEvent → owning mutation/page hook.

import { useEffect } from 'react';

import { socketService } from '@/lib/socket';

/**
 * @description Subscribes the owning sub-module to an approved socket event and unsubscribes on unmount.
 * @dependencies Uses centralized socketService at @/lib/socket (no direct io() or WebSocket instantiation).
 * @edge-case Re-subscribes cleanly if event or handler identity changes.
 */
export function useSuperadminAccountProfileOverviewSocketEvent(
  event: string,
  handler: (payload: unknown) => void,
): void {
  // EFFECT INTENT: Register centralized socket listener and remove it on unmount or dependency change.
  useEffect(() => socketService.subscribe(event, handler), [event, handler]);
}
