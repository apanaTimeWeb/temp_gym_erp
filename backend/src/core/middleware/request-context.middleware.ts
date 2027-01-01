// RESPONSIBILITY: Establishes requestId, traceId, mobile metadata, and AsyncLocalStorage scope per HTTP request (Rules 14, 57, 120).
// FLOW: Incoming HTTP request -> RequestContextMiddleware -> requestContextStorage.run() -> downstream guards/controllers.

import { Injectable, NestMiddleware } from '@nestjs/common';

import { DEFAULT_LANGUAGE } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import {
  emitHttpCompletion,
  requestContextStorage,
} from '@/core/middleware/request-context-storage';
import { generateUuidV4, isUuidV4 } from '@/core/utils/uuid.utils';

import type { ClientMetadata, RequestExecutionContext } from '@/core/types/tenant-context.types';
import type { NextFunction, Request, Response } from 'express';

/**
 * Extracts a single header value safely without trusting arbitrary array inputs.
 */
function readHeader(req: Request, name: string): string | undefined {
  const value = req.headers[name];
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return undefined;
}

/**
 * Parses observability-only client headers (NEVER used for authorization or tenant routing, Rule 120).
 */
function extractClientMetadata(req: Request): ClientMetadata {
  const rawPlatform = readHeader(req, HTTP_HEADERS.X_CLIENT_PLATFORM)?.toUpperCase();
  const platform =
    rawPlatform === 'IOS' || rawPlatform === 'ANDROID' || rawPlatform === 'WEB'
      ? rawPlatform
      : undefined;

  return {
    platform,
    appVersion: readHeader(req, HTTP_HEADERS.X_CLIENT_VERSION),
    acceptLanguage: readHeader(req, HTTP_HEADERS.ACCEPT_LANGUAGE) ?? DEFAULT_LANGUAGE,
    ipAddress: req.ip,
  };
}

/**
 * Middleware creating an isolated AsyncLocalStorage RequestExecutionContext for every incoming HTTP request.
 * Preserves valid caller UUIDv4 X-Request-Id values; generates a fresh UUIDv4 otherwise.
 */
@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  /**
   * Initializes request correlation metadata and echoes X-Request-Id on the response.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   * @param next - Express continuation callback.
   */
  use(req: Request, res: Response, next: NextFunction): void {
    const incomingId = readHeader(req, HTTP_HEADERS.X_REQUEST_ID);
    const requestId = incomingId && isUuidV4(incomingId) ? incomingId : generateUuidV4();
    const traceId = generateUuidV4().replace(/-/g, '');
    const spanId = generateUuidV4().replace(/-/g, '').slice(0, 16);

    res.setHeader(HTTP_HEADERS.X_REQUEST_ID, requestId);

    const startedAt = Date.now();
    const context: RequestExecutionContext = {
      requestId,
      traceId,
      spanId,
      method: req.method,
      routeTemplate: req.baseUrl || req.path,
      routeMatched: false,
      client: extractClientMetadata(req),
    };

    res.once('finish', () => {
      // BUG-0315: Emit Prometheus telemetry strictly after Express writes final statusCode (captures 401/403/404/500).
      // Use 'unmatched' when no route template was matched to prevent high-cardinality raw UUID labels (Rule 32).
      const safeRoute = context.routeMatched ? context.routeTemplate : 'unmatched';
      emitHttpCompletion({
        method: context.method,
        route: safeRoute,
        statusCode: res.statusCode,
        durationMs: Date.now() - startedAt,
      });
    });

    requestContextStorage.run(context, () => next());
  }
}
