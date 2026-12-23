// RESPONSIBILITY: Wraps all successful HTTP controller returns in canonical ApiSuccess<T> or RAG markdown (Rules 28, 82, 94, 117).
// FLOW: Controller returns payload (or { data, meta }) -> ResponseInterceptor -> ApiSuccess<T> or text/markdown.

import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { Observable, map } from 'rxjs';

import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import {
  RAG_RESPONSE_METADATA_KEY,
  RagProjectionMapper,
} from '@/core/decorators/rag-response.decorator';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import type { ApiSuccess } from '@/core/types/api-response.types';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { Request, Response } from 'express';

/**
 * Shape controllers may return when providing pre-calculated PaginationMeta alongside items.
 */
interface PaginatedControllerResult<T> {
  data: T;
  meta?: PaginationMeta;
  message?: string;
}

function isPaginatedResult<T>(value: unknown): value is PaginatedControllerResult<T> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    Object.prototype.hasOwnProperty.call(record, 'data') &&
    Object.prototype.hasOwnProperty.call(record, 'meta')
  );
}

function isAlreadyApiSuccess(value: unknown): value is ApiSuccess<unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    record.success === true &&
    typeof record.requestId === 'string' &&
    Object.prototype.hasOwnProperty.call(record, 'data')
  );
}

/**
 * Global response envelope interceptor guaranteeing 100% parity with frontend src/lib/api.ts.
 * Dynamically emits text/markdown when ?format=rag is passed on a GET handler decorated with @RagResponse().
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiSuccess<T> | string> {
  constructor(private readonly reflector: Reflector) {}

  /**
   * Transforms controller return values into canonical ApiSuccess<T> or RAG markdown projections.
   *
   * @param context - NestJS execution context.
   * @param next - Next handler observable stream.
   */
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<ApiSuccess<T> | string> {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const requestId = getCurrentRequestContext()?.requestId ?? generateUuidV4();

    // Operational text probes (e.g. Prometheus /metrics) opt out via Content-Type already set.
    const existingContentType = res.getHeader(HTTP_HEADERS.CONTENT_TYPE);
    const isPlainMetrics =
      typeof existingContentType === 'string' && existingContentType.includes('text/plain');

    const ragMapper = this.reflector.get<RagProjectionMapper | undefined>(
      RAG_RESPONSE_METADATA_KEY,
      context.getHandler(),
    );
    const wantsRag =
      req.method === 'GET' && req.query.format === 'rag' && typeof ragMapper === 'function';

    return next.handle().pipe(
      map((payload: T): ApiSuccess<T> | string => {
        if (isPlainMetrics && typeof payload === 'string') {
          return payload;
        }
        if (wantsRag && ragMapper) {
          res.setHeader(HTTP_HEADERS.CONTENT_TYPE, HTTP_HEADERS.CONTENT_TYPE_MARKDOWN);
          const unwrap = isPaginatedResult(payload) ? payload.data : payload;
          return ragMapper(unwrap);
        }
        if (isAlreadyApiSuccess(payload)) {
          return payload as ApiSuccess<T>;
        }
        const statusCode = (res.statusCode || HttpStatus.OK) as HttpStatus;
        if (isPaginatedResult<T>(payload)) {
          return {
            success: true,
            message: payload.message ?? 'Request completed successfully.',
            data: payload.data,
            ...(payload.meta ? { meta: payload.meta } : {}),
            requestId,
            statusCode,
          };
        }
        return {
          success: true,
          message: 'Request completed successfully.',
          data: payload,
          requestId,
          statusCode,
        };
      }),
    );
  }
}
