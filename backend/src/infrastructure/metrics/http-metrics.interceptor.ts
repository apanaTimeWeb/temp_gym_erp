// RESPONSIBILITY: Captures matched route template, request latency, and HTTP status into Prometheus metrics (Rules 14 & 32).
// FLOW: HTTP request -> HttpMetricsInterceptor -> updates routeTemplate in AsyncLocalStorage -> records histogram sample.

import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';

import { Observable, tap } from 'rxjs';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import { MetricsService } from '@/infrastructure/metrics/metrics.service';

import type { Request, Response } from 'express';

/**
 * Global HTTP metrics interceptor preventing high-cardinality raw UUID metric labels (Rules 14 & 32).
 */
@Injectable()
export class HttpMetricsInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: MetricsService) {}

  /**
   * Measures response duration and updates the matched Express route template in context.
   */
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const startedAt = Date.now();
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    const routePath =
      typeof req.route?.path === 'string'
        ? `${req.baseUrl ?? ''}${req.route.path}`
        : req.baseUrl || req.path || 'unknown';

    const store = getCurrentRequestContext();
    if (store) {
      store.routeTemplate = routePath;
    }

    return next.handle().pipe(
      tap({
        next: () => {
          this.metricsService.recordHttpRequest(
            req.method,
            routePath,
            String(res.statusCode),
            Date.now() - startedAt,
          );
        },
        error: () => {
          this.metricsService.recordHttpRequest(
            req.method,
            routePath,
            String(res.statusCode),
            Date.now() - startedAt,
          );
        },
      }),
    );
  }
}
