// RESPONSIBILITY: Converts all thrown HttpExceptions, validation failures, and unexpected errors into canonical ApiFailure (Rules 9, 28, 64, 98).
// FLOW: Any thrown exception -> ValidationExceptionFilter -> logs sanitized context -> JSON ApiFailure matching frontend api.ts.

import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import type { ApiFailure, ValidationErrorItem } from '@/core/types/api-response.types';
import type { Response } from 'express';

/** Internal structured payload emitted by GlobalValidationPipe and typed domain exceptions. */
interface StructuredExceptionBody {
  message?: string | string[];
  error?: string;
  errorCode?: string;
  validationErrors?: ValidationErrorItem[];
}

/** RFC 7231 / Rule 120 status omitted from NestJS v10 HttpStatus enum. */
const UPGRADE_REQUIRED_STATUS = 426 as HttpStatus;

function defaultCategoryForStatus(status: HttpStatus): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return ERROR_CATEGORIES.VALIDATION_ERROR;
    case HttpStatus.UNAUTHORIZED:
      return ERROR_CATEGORIES.UNAUTHORIZED;
    case HttpStatus.FORBIDDEN:
      return ERROR_CATEGORIES.FORBIDDEN;
    case HttpStatus.NOT_FOUND:
      return ERROR_CATEGORIES.NOT_FOUND;
    case HttpStatus.CONFLICT:
      return ERROR_CATEGORIES.CONFLICT;
    case HttpStatus.TOO_MANY_REQUESTS:
      return ERROR_CATEGORIES.TOO_MANY_REQUESTS;
    case UPGRADE_REQUIRED_STATUS:
      return ERROR_CATEGORIES.UPGRADE_REQUIRED;
    case HttpStatus.GONE:
      return ERROR_CATEGORIES.ENDPOINT_RETIRED;
    case HttpStatus.GATEWAY_TIMEOUT:
      return ERROR_CATEGORIES.TIMEOUT;
    case HttpStatus.SERVICE_UNAVAILABLE:
      return ERROR_CATEGORIES.SERVICE_UNAVAILABLE;
    default:
      return ERROR_CATEGORIES.INTERNAL_SERVER_ERROR;
  }
}

function defaultErrorCodeForStatus(status: HttpStatus): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return CORE_ERROR_CODES.VALIDATION_DTO_FAILED;
    case HttpStatus.UNAUTHORIZED:
      return CORE_ERROR_CODES.AUTH_TOKEN_INVALID;
    case HttpStatus.FORBIDDEN:
      return CORE_ERROR_CODES.AUTH_ROLE_FORBIDDEN;
    case HttpStatus.NOT_FOUND:
      return CORE_ERROR_CODES.SYSTEM_NOT_FOUND;
    case HttpStatus.METHOD_NOT_ALLOWED:
      return CORE_ERROR_CODES.SYSTEM_METHOD_NOT_ALLOWED;
    case HttpStatus.CONFLICT:
      return CORE_ERROR_CODES.SYSTEM_CONFLICT;
    case HttpStatus.PAYLOAD_TOO_LARGE:
      return CORE_ERROR_CODES.SYSTEM_PAYLOAD_TOO_LARGE;
    case HttpStatus.TOO_MANY_REQUESTS:
      return CORE_ERROR_CODES.SYSTEM_RATE_LIMITED;
    case HttpStatus.SERVICE_UNAVAILABLE:
      return CORE_ERROR_CODES.SYSTEM_SERVICE_UNAVAILABLE;
    default:
      return CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR;
  }
}

/**
 * Global exception filter guaranteeing every error matches ApiFailure (Rule 28, Rule 98, frontend api.ts).
 * Enforces: data === null, body.statusCode === HTTP status, valid UUID requestId,
 * and validationErrors emitted strictly on HttpStatus.BAD_REQUEST.
 */
@Catch()
export class ValidationExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ValidationExceptionFilter.name);

  /**
   * Formats any caught exception into the canonical ApiFailure JSON envelope.
   *
   * @param exception - Unknown thrown error or HttpException instance.
   * @param host - NestJS arguments host providing HTTP response.
   */
  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const context = getCurrentRequestContext();
    const requestId = context?.requestId ?? generateUuidV4();

    const envelope = this.buildFailureEnvelope(exception, requestId);

    // Log strictly sanitized metadata — NEVER request/response bodies or credentials (Rule 14).
    this.logger.error(
      `HTTP ${envelope.statusCode} ${envelope.errorCode} requestId=${requestId} route=${context?.routeTemplate ?? 'unknown'}`,
    );

    res.setHeader(HTTP_HEADERS.X_REQUEST_ID, requestId);
    res.setHeader(HTTP_HEADERS.CACHE_CONTROL, 'private, no-store');
    res.status(envelope.statusCode).json(envelope);
  }

  /**
   * Maps HttpException or unexpected runtime errors into a deterministic ApiFailure object.
   */
  private buildFailureEnvelope(exception: unknown, requestId: string): ApiFailure {
    if (!(exception instanceof HttpException)) {
      return {
        success: false,
        message: 'An unexpected internal error occurred.',
        data: null,
        error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        requestId,
      };
    }

    const statusCode = exception.getStatus() as HttpStatus;
    const raw = exception.getResponse();
    const body: StructuredExceptionBody =
      typeof raw === 'string' ? { message: raw } : (raw as StructuredExceptionBody);

    const validationErrors =
      statusCode === HttpStatus.BAD_REQUEST && Array.isArray(body.validationErrors)
        ? body.validationErrors
        : undefined;

    const message = Array.isArray(body.message)
      ? 'Validation failed. Please check the highlighted fields.'
      : (body.message ?? exception.message ?? 'Request failed.');

    return {
      success: false,
      message,
      data: null,
      error: body.error ?? defaultCategoryForStatus(statusCode),
      errorCode:
        body.errorCode ??
        (validationErrors
          ? CORE_ERROR_CODES.VALIDATION_DTO_FAILED
          : defaultErrorCodeForStatus(statusCode)),
      statusCode,
      requestId,
      ...(validationErrors ? { validationErrors } : {}),
    };
  }
}
