// RESPONSIBILITY: Captures matched Express route template into AsyncLocalStorage for accurate Prometheus labels (Rules 14 & 32).
// FLOW: HTTP request -> HttpMetricsInterceptor -> marks routeTemplate & routeMatched -> RequestContextMiddleware emits on finish.

import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';

import { Observable } from 'rxjs';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import type { Request } from 'express';

/**
 * Global HTTP route-template interceptor preventing high-cardinality raw UUID metric labels (Rules 14 & 32).
 * Actual counter/histogram recording executes on `res.once('finish')` in RequestContextMiddleware so
 * guard failures (401/403), unmatched routes (404), and thrown exceptions record accurate final status codes (BUG-0315).
 */
@Injectable()
export class HttpMetricsInterceptor implements NestInterceptor {
  /**
   * Updates the matched Express route template in AsyncLocalStorage context.
   */
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();

    const routePath =
      typeof req.route?.path === 'string'
        ? `${req.baseUrl ?? ''}${req.route.path}`
        : req.baseUrl || req.path || 'unknown';

    const store = getCurrentRequestContext();
    if (store) {
      store.routeTemplate = routePath;
      store.routeMatched = typeof req.route?.path === 'string';
    }

    return next.handle();
  }
}
