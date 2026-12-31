// RESPONSIBILITY: Bootstraps the NestJS monolith with Helmet, compression, strict CORS, 1mb body limit, URI versioning, Swagger, and graceful shutdown.
// FLOW: Process start -> bootstrap() -> NestFactory.create(AppModule) -> global middleware/pipes -> app.listen(PORT).

import { VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import compression from 'compression';
import { json, urlencoded } from 'express';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { types as pgTypes } from 'pg';

import { AppConfigService } from '@/core/config/app-config.service';
import { setupSwagger } from '@/core/config/swagger.config';
import { createGlobalValidationPipe } from '@/core/pipes/global-validation.pipe';

import { AppModule } from '@/app.module';

// BUG-0258: Keep PostgreSQL DATE (OID 1082) as exact civil YYYY-MM-DD strings (never shift via host local TZ).
pgTypes.setTypeParser(1082, (value: string): string => value);

/**
 * Application bootstrap enforcing Rules 12, 13, 14, 20, 22, 25, 26, 37, 98, and 116.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const pinoLogger = app.get(Logger);
  app.useLogger(pinoLogger);

  const appConfig = app.get(AppConfigService);

  // Rule 22: Security headers & strict CORS allowlist (browser protection; mobile uses JWT + TLS).
  app.use(helmet());
  app.enableCors({
    origin: appConfig.get('CORS_ALLOWED_ORIGINS'),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Authorization',
      'Content-Type',
      'Accept',
      'Accept-Language',
      'Idempotency-Key',
      'X-Idempotency-Key',
      'X-Request-Id',
      'X-Client-Platform',
      'X-Client-Version',
    ],
    exposedHeaders: ['X-Request-Id', 'X-Cache', 'Deprecation', 'Sunset'],
  });

  // Rule 20: HTTP response compression (gzip/deflate).
  app.use(compression());

  // Rule 37: Default 1mb JSON/urlencoded payload ceiling (file uploads override per endpoint, Rule 72).
  app.use(json({ limit: '1mb' }));
  app.use(urlencoded({ extended: true, limit: '1mb' }));

  // Rule 26: Global URI versioning (/api/v1/...); /health & /metrics opt out via VERSION_NEUTRAL.
  app.setGlobalPrefix('api', {
    exclude: ['health/live', 'health/ready', 'health/deep', 'metrics'],
  });
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: appConfig.get('API_DEFAULT_VERSION'),
  });

  // Rules 37 & 98: Strict DTO validation with dot-notation field errors.
  app.useGlobalPipes(createGlobalValidationPipe());

  // Rules 12 & 116: MCP-ready OpenAPI/Swagger specification outside production.
  if (!appConfig.isProduction()) {
    setupSwagger(app, appConfig.get('APP_NAME'), appConfig.get('API_DEFAULT_VERSION'));
  }

  // Rule 25: Graceful SIGINT/SIGTERM shutdown draining active pools and queues.
  app.enableShutdownHooks();

  const port = appConfig.get('PORT');
  await app.listen(port);
  pinoLogger.log(`Backend listening on port=${port} env=${appConfig.get('NODE_ENV')}`);
}

void bootstrap();
