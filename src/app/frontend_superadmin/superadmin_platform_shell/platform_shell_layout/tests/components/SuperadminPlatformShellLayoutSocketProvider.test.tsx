import React from 'react';

import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const socketMock = vi.hoisted(() => {
  const listeners = new Map<string, (...args: unknown[]) => void>();
  let anyHandler: ((event: string, payload: unknown) => void) | null = null;
  let sessionCallback: (() => void) | null = null;
  const instance = {
    on: vi.fn((event: string, handler: (...args: unknown[]) => void) => {
      listeners.set(event, handler);
    }),
    off: vi.fn((event: string) => {
      listeners.delete(event);
    }),
    onAny: vi.fn((handler: (event: string, payload: unknown) => void) => {
      anyHandler = handler;
    }),
    offAny: vi.fn(() => {
      anyHandler = null;
    }),
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
  return {
    instance,
    io: vi.fn(() => instance),
    subscribeSessionInvalidated: vi.fn((cb: () => void) => {
      sessionCallback = cb;
      return () => {
        sessionCallback = null;
      };
    }),
    triggerConnect: () => listeners.get('connect')?.(),
    triggerEvent: (event: string, payload: unknown) => anyHandler?.(event, payload),
    triggerSessionInvalidated: () => sessionCallback?.(),
    reset: () => {
      listeners.clear();
      anyHandler = null;
      sessionCallback = null;
      vi.clearAllMocks();
    },
  };
});

vi.mock('socket.io-client', () => ({ io: socketMock.io }));
vi.mock('@/lib/session_events', () => ({ subscribeSessionInvalidated: socketMock.subscribeSessionInvalidated }));
vi.mock('@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/config/superadmin_platform_shell_layout_environment_config', () => ({
  SuperadminPlatformShellLayoutEnvironmentConfig: { websocketUrl: 'wss://ws.example.test' },
}));

import {
  SuperadminPlatformShellLayoutSocketProvider,
  useSuperadminSocket,
  useSuperadminSocketEvent,
} from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/components/SuperadminPlatformShellLayoutSocketProvider';

function SocketConsumer({ onEvent, tick }: { onEvent: (payload: unknown) => void; tick: number }) {
  const { connected } = useSuperadminSocket();
  useSuperadminSocketEvent('SYNC_UPDATED', (payload) => onEvent({ tick, payload }));
  return <span data-testid="connected">{String(connected)}</span>;
}

describe('SuperadminPlatformShellLayoutSocketProvider', () => {
  beforeEach(() => {
    socketMock.reset();
  });

  it('uses websocket-only transport, delivers latest handler without resubscribing, and disconnects on session invalidation', () => {
    const received = vi.fn();
    const { rerender, unmount } = render(
      <SuperadminPlatformShellLayoutSocketProvider>
        <SocketConsumer onEvent={received} tick={1} />
      </SuperadminPlatformShellLayoutSocketProvider>,
    );

    expect(socketMock.io).toHaveBeenCalledWith(
      'wss://ws.example.test',
      expect.objectContaining({ autoConnect: false, transports: ['websocket'] }),
    );
    expect(socketMock.instance.connect).toHaveBeenCalledTimes(1);

    act(() => socketMock.triggerConnect());
    expect(screen.getByTestId('connected')).toHaveTextContent('true');

    rerender(
      <SuperadminPlatformShellLayoutSocketProvider>
        <SocketConsumer onEvent={received} tick={2} />
      </SuperadminPlatformShellLayoutSocketProvider>,
    );

    act(() => socketMock.triggerEvent('SYNC_UPDATED', { ok: true }));
    expect(received).toHaveBeenCalledWith({ tick: 2, payload: { ok: true } });

    act(() => socketMock.triggerSessionInvalidated());
    expect(socketMock.instance.disconnect).toHaveBeenCalled();
    expect(screen.getByTestId('connected')).toHaveTextContent('false');

    act(() => socketMock.triggerEvent('SYNC_UPDATED', { ok: false }));
    expect(received).toHaveBeenCalledTimes(1);

    unmount();
    expect(socketMock.instance.offAny).toHaveBeenCalled();
  });
});
