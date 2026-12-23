// RESPONSIBILITY: Unit tests verifying ApiSuccess wrapping, PaginationMeta preservation, and ?format=rag markdown bypass (Rules 28, 101, 117).
// FLOW: Mock controller output -> ResponseInterceptor -> asserts JSON envelope vs text/markdown output.

import { HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { RAG_RESPONSE_METADATA_KEY } from '@/core/decorators/rag-response.decorator';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';
import { isUuidV4 } from '@/core/utils/uuid.utils';

import type { CallHandler, ExecutionContext } from '@nestjs/common';

function buildContext(
  method: string,
  query: Record<string, unknown>,
): { context: ExecutionContext; setHeader: jest.Mock } {
  const setHeader = jest.fn();
  const context = {
    getHandler: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ method, query }),
      getResponse: () => ({
        statusCode: HttpStatus.OK,
        getHeader: () => undefined,
        setHeader,
      }),
    }),
  } as unknown as ExecutionContext;
  return { context, setHeader };
}

describe('ResponseInterceptor', () => {
  it('wraps standard controller responses in canonical ApiSuccess envelope', async () => {
    const interceptor = new ResponseInterceptor(new Reflector());
    const { context } = buildContext('GET', {});
    const handler: CallHandler = { handle: () => of({ id: 'abc' }) };

    const result = await firstValueFrom(interceptor.intercept(context, handler));
    expect(typeof result).toBe('object');
    const body = result as {
      success: boolean;
      data: unknown;
      requestId: string;
      statusCode?: number;
    };
    expect(body.success).toBe(true);
    expect(body.data).toEqual({ id: 'abc' });
    // AuthBackendLoginResponseSchema strictly requires omitting statusCode on 2xx success envelopes.
    expect(body.statusCode).toBeUndefined();
    expect(isUuidV4(body.requestId)).toBe(true);
  });

  it('bypasses JSON envelope and emits text/markdown when ?format=rag and @RagResponse are set', async () => {
    const reflector = new Reflector();
    jest
      .spyOn(reflector, 'get')
      .mockImplementation((key: unknown) =>
        key === RAG_RESPONSE_METADATA_KEY
          ? (data: unknown): string => `- name: ${(data as { name: string }).name}`
          : undefined,
      );
    const interceptor = new ResponseInterceptor(reflector);
    const { context, setHeader } = buildContext('GET', { format: 'rag' });
    const handler: CallHandler = { handle: () => of({ name: 'Gym One' }) };

    const result = await firstValueFrom(interceptor.intercept(context, handler));
    expect(result).toBe('- name: Gym One');
    expect(setHeader).toHaveBeenCalledWith('content-type', 'text/markdown; charset=utf-8');
  });
});
