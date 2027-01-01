// RESPONSIBILITY: Unit tests verifying canonical ApiFailure envelope parity with frontend src/lib/api.ts (Rules 28, 98, 101).
// FLOW: Thrown HttpExceptions -> ValidationExceptionFilter.catch() -> asserts statusCode, data:null, requestId, validationErrors.

import {
  BadRequestException,
  ForbiddenException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { CORE_ERROR_CODES } from '@/core/constants/error-codes.constants';
import { ValidationExceptionFilter } from '@/core/filters/validation-exception.filter';
import { isUuidV4 } from '@/core/utils/uuid.utils';

import type { ArgumentsHost } from '@nestjs/common';

function createMockHost(): {
  host: ArgumentsHost;
  statusMock: jest.Mock;
  jsonMock: jest.Mock;
  setHeaderMock: jest.Mock;
} {
  const jsonMock = jest.fn();
  const statusMock = jest.fn().mockReturnValue({ json: jsonMock });
  const setHeaderMock = jest.fn();
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status: statusMock, setHeader: setHeaderMock }),
    }),
  } as unknown as ArgumentsHost;
  return { host, statusMock, jsonMock, setHeaderMock };
}

describe('ValidationExceptionFilter', () => {
  const filter = new ValidationExceptionFilter();

  it('returns validationErrors on HTTP 400 with data:null and valid UUID requestId', () => {
    const { host, statusMock, jsonMock } = createMockHost();
    const exception = new BadRequestException({
      message: 'Validation failed.',
      errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED,
      validationErrors: [{ field: 'email', message: 'email must be valid' }],
    });

    filter.catch(exception, host);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    const body = jsonMock.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(body.success).toBe(false);
    expect(body.data).toBeNull();
    expect(body.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(isUuidV4(String(body.requestId))).toBe(true);
    expect(body.validationErrors).toEqual([{ field: 'email', message: 'email must be valid' }]);
  });

  it('omits validationErrors on non-400 errors and masks unknown exceptions as HTTP 500', () => {
    const notFound = createMockHost();
    filter.catch(
      new NotFoundException({ message: 'Missing', errorCode: 'MEMBERS.MEMBER.NOT_FOUND' }),
      notFound.host,
    );
    expect(notFound.statusMock).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    const nfBody = notFound.jsonMock.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(nfBody.validationErrors).toBeUndefined();
    expect(nfBody.data).toBeNull();

    const boom = createMockHost();
    filter.catch(new Error('raw db password leak'), boom.host);
    expect(boom.statusMock).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    const errBody = boom.jsonMock.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(String(errBody.message)).not.toContain('password');
    expect(errBody.errorCode).toBe(CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR);
  });

  it('maps built-in HttpExceptions without custom errorCode to accurate canonical codes (BUG-0314)', () => {
    const cases: Array<{ err: Error; status: HttpStatus; code: string }> = [
      {
        err: new NotFoundException('Cannot GET /api/v1/health/live'),
        status: HttpStatus.NOT_FOUND,
        code: CORE_ERROR_CODES.SYSTEM_NOT_FOUND,
      },
      {
        err: new UnauthorizedException('Unauthorized'),
        status: HttpStatus.UNAUTHORIZED,
        code: CORE_ERROR_CODES.AUTH_TOKEN_INVALID,
      },
      {
        err: new ForbiddenException('Forbidden'),
        status: HttpStatus.FORBIDDEN,
        code: CORE_ERROR_CODES.AUTH_ROLE_FORBIDDEN,
      },
    ];
    for (const tc of cases) {
      const mock = createMockHost();
      filter.catch(tc.err, mock.host);
      expect(mock.statusMock).toHaveBeenCalledWith(tc.status);
      const body = mock.jsonMock.mock.calls[0]?.[0] as Record<string, unknown>;
      expect(body.errorCode).toBe(tc.code);
      expect(body.statusCode).toBe(tc.status);
      expect(body.data).toBeNull();
    }
  });
});
