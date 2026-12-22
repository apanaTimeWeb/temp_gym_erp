/**
 * Canonical Global WebSocket Transport & Adapter
 */
import type { Socket } from 'socket.io-client';
import { logger } from '@/lib/logger';
import { env } from '@/config/env';

type EventHandler = (...args: unknown[]) => void;

class SocketStub {
  private handlers = new Map<string, Set<EventHandler>>();
  public connected = false;

  private readonly simulationEnabled = process.env.NODE_ENV !== 'production' &&
    (process.env.NODE_ENV === 'test' || env.NEXT_PUBLIC_API_DEMO_MODE === 'true');

  on(event: string, handler: EventHandler) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }
    this.handlers.get(event)?.add(handler);
    return this;
  }

  off(event: string, handler?: EventHandler) {
    if (!handler) {
      this.handlers.delete(event);
    } else {
      this.handlers.get(event)?.delete(handler);
    }
    return this;
  }

  emit(event: string, ...args: unknown[]) {
    if (!this.simulationEnabled) {
      logger.warn('Shared realtime transport is unavailable: no verified host connection contract.');
      return this;
    }
    this.handlers.get(event)?.forEach((fn) => {
      try {
        fn(...args);
      } catch {
        logger.error('Local realtime fixture handler failed');
      }
    });
    return this;
  }

  connect() {
    // Never pretend a production connection exists when no host transport is configured.
    this.connected = this.simulationEnabled;
    return this;
  }

  disconnect() {
    this.connected = false;
    return this;
  }

  close() {
    this.connected = false;
    return this;
  }
}

const defaultSocket = new SocketStub() as unknown as Socket;

export function getSocket(): Socket {
  return defaultSocket;
}

export const socketService = {
  subscribe: <T>(event: string, callback: (data: T) => void): (() => void) => {
    const handler = (data: unknown) => callback(data as T);
    defaultSocket.on(event, handler as EventHandler);
    return () => {
      defaultSocket.off(event, handler as EventHandler);
    };
  },
  emit: (event: string, payload: unknown): void => {
    defaultSocket.emit(event, payload);
  },
};

export default socketService;

