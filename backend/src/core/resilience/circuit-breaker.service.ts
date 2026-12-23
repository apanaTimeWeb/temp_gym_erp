// RESPONSIBILITY: Wraps external service adapter calls in an opossum CircuitBreaker with HTTP 503 fail-fast (Rules 0G-A, 47, 97).
// FLOW: External Adapter -> CircuitBreakerService.execute() -> open/half-open/closed protection -> typed ServiceUnavailableException.

import { HttpStatus, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';

import CircuitBreaker from 'opossum';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

/**
 * Configuration options when registering a named downstream circuit breaker.
 */
export interface CircuitBreakerOptions {
  /** Logical adapter name for metrics/logs (e.g. "stripe-payments", "whatsapp-dispatch"). */
  name: string;
  /** Per-call timeout budget in milliseconds from TIMEOUT_CONFIG (Rule 97). */
  timeoutMs?: number;
  /** Error percentage threshold (1-100) before opening the circuit. */
  errorThresholdPercentage?: number;
  /** Cooldown period in milliseconds before attempting half-open probe. */
  resetTimeoutMs?: number;
}

/**
 * Centralized circuit breaker factory preventing slow external dependencies from exhausting threads (Rule 47).
 */
@Injectable()
export class CircuitBreakerService {
  private readonly logger = new Logger(CircuitBreakerService.name);
  private readonly breakers = new Map<string, CircuitBreaker<[() => Promise<unknown>], unknown>>();

  /**
   * Executes an external operation through a named circuit breaker.
   *
   * @typeParam T - Resolved payload type of the external call.
   * @param options - Breaker name, timeout, and thresholds.
   * @param action - Asynchronous external adapter invocation.
   * @returns Resolved result of action when circuit is closed or half-open probe succeeds.
   * @throws ServiceUnavailableException with HTTP 503 when circuit is open or downstream times out.
   */
  async execute<T>(options: CircuitBreakerOptions, action: () => Promise<T>): Promise<T> {
    const breaker = this.getOrCreateBreaker(options);
    try {
      return (await breaker.fire(action)) as T;
    } catch {
      throw new ServiceUnavailableException({
        message: `External dependency "${options.name}" is temporarily unavailable.`,
        error: ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
        errorCode: CORE_ERROR_CODES.INFRA_CIRCUIT_OPEN,
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      });
    }
  }

  /**
   * Returns an existing breaker by logical name or initializes a new opossum instance with lifecycle logging.
   */
  private getOrCreateBreaker(
    options: CircuitBreakerOptions,
  ): CircuitBreaker<[() => Promise<unknown>], unknown> {
    const existing = this.breakers.get(options.name);
    if (existing) {
      return existing;
    }

    const breaker = new CircuitBreaker(
      async (fn: () => Promise<unknown>): Promise<unknown> => fn(),
      {
        timeout: options.timeoutMs ?? TIMEOUT_CONFIG.EXTERNAL_API_DEFAULT_MS,
        errorThresholdPercentage: options.errorThresholdPercentage ?? 50,
        resetTimeout: options.resetTimeoutMs ?? 30_000,
      },
    );

    breaker.on('open', () => this.logger.warn(`Circuit breaker OPEN name=${options.name}`));
    breaker.on('halfOpen', () => this.logger.log(`Circuit breaker HALF_OPEN name=${options.name}`));
    breaker.on('close', () => this.logger.log(`Circuit breaker CLOSED name=${options.name}`));

    this.breakers.set(options.name, breaker);
    return breaker;
  }
}
