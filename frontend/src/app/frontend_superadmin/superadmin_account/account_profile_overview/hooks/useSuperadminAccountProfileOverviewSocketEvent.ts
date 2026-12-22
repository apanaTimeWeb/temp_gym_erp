'use client';

// RESPONSIBILITY: Subscribes account_profile_overview to centralized WebSocket events with automatic unmount cleanup.
// DATA FLOW: @/lib/socket → useSuperadminAccountProfileOverviewSocketEvent → owning mutation/page hook.

import { useEffect, useRef } from 'react';

import { socketService } from '@/lib/socket';

/**
 * @description Subscribes the owning sub-module to an approved socket event and unsubscribes on unmount.
 * @dependencies Uses centralized socketService at @/lib/socket (no direct io() or WebSocket instantiation).
 * @edge-case Stores the latest handler in a ref so unstable callbacks never cause subscribe/unsubscribe churn.
 */
export function useSuperadminAccountProfileOverviewSocketEvent(
  event: string,
  handler: (payload: unknown) => void,
): void {
  const handlerRef = useRef(handler);

  // EFFECT INTENT: Keep the latest event handler without re-subscribing to the socket channel.
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  // EFFECT INTENT: Register centralized socket listener and remove it on unmount or event change.
  useEffect(() => socketService.subscribe(event, (payload: unknown) => handlerRef.current(payload)), [event]);
}
