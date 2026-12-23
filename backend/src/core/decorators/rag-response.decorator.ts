// RESPONSIBILITY: Declares metadata attaching a sub-module-local RAG markdown mapper to GET endpoints (Rule 117).
// FLOW: @RagResponse(mapperFn) -> ResponseInterceptor detects ?format=rag -> text/markdown; charset=utf-8 output.

import { SetMetadata } from '@nestjs/common';

/** Metadata key storing the sub-module local RAG projection function. */
export const RAG_RESPONSE_METADATA_KEY = 'gym_erp:rag_response_mapper';

/**
 * Pure projection function implemented locally inside {submodule}-mappers/[role]-[submodule]-rag.mapper.ts.
 * Zero global formatting dependencies allowed (Rule 117).
 */
export type RagProjectionMapper<T = unknown> = (data: T) => string;

/**
 * Enables universal ?format=rag markdown projection on a read-only GET handler (Rule 117).
 *
 * @param mapper - Pure sub-module local serializer converting response data to token-optimized markdown.
 */
export const RagResponse = <T>(mapper: RagProjectionMapper<T>): MethodDecorator =>
  SetMetadata(RAG_RESPONSE_METADATA_KEY, mapper as unknown as RagProjectionMapper);
