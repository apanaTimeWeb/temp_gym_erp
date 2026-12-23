// RESPONSIBILITY: Configures OpenAPI/Swagger documentation for MCP-ready typed API discovery (Rules 12 & 116).
// FLOW: main.ts -> setupSwagger(app, appConfig) -> serves /api/docs outside production or when enabled.

import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AUTH_SESSION_COOKIES } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import type { INestApplication } from '@nestjs/common';

/**
 * Mounts Swagger/OpenAPI specification at `/api/docs` with Bearer + HttpOnly cookie + Idempotency-Key metadata.
 *
 * @param app - Initialized NestJS application instance.
 * @param title - Human-readable OpenAPI title.
 * @param version - Active API semantic version.
 */
export function setupSwagger(app: INestApplication, title: string, version: string): void {
  const config = new DocumentBuilder()
    .setTitle(title)
    .setDescription(
      'Enterprise Gym ERP modular-monolith REST API (canonical ApiResponse<T> envelope, Rule 116 MCP-ready).',
    )
    .setVersion(version)
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'jwt')
    .addCookieAuth(AUTH_SESSION_COOKIES.ACCESS_TOKEN)
    .addGlobalParameters({
      name: HTTP_HEADERS.ACCEPT_LANGUAGE,
      in: 'header',
      required: false,
      description: 'Active launch language (en or hi, Rule 107).',
      schema: { type: 'string', default: 'en' },
    })
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
}
