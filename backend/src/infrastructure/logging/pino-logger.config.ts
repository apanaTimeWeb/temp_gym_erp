// RESPONSIBILITY: Configures structured nestjs-pino logging with correlation context and strict PII/secret redaction (Rules 14 & 35).
// FLOW: AppConfigService -> buildPinoLoggerConfig() -> LoggerModule.forRoot() -> JSON structured logs.

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import type { AppConfigService } from '@/core/config/app-config.service';
import type { Params } from 'nestjs-pino';

/**
 * Redacted field paths guaranteed NEVER to appear in structured log output (Rules 14 & 35).
 */
export const PINO_REDACT_PATHS: readonly string[] = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'res.headers["set-cookie"]',
  'req.body',
  'res.body',
  '*.password',
  '*.tempPassword',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.otp',
  '*.aadhaar',
  '*.cardNumber',
  '*.secret',
];

/**
 * Builds the canonical nestjs-pino logger configuration attaching requestId, traceId, spanId, and tenantId.
 *
 * @param appConfig - Typed centralized AppConfigService.
 */
export function buildPinoLoggerConfig(appConfig: AppConfigService): Params {
  return {
    pinoHttp: {
      level: appConfig.get('LOG_LEVEL'),
      redact: {
        paths: [...PINO_REDACT_PATHS],
        censor: '[REDACTED]',
      },
      customProps: (): Record<string, unknown> => {
        const ctx = getCurrentRequestContext();
        return {
          service: appConfig.get('APP_NAME'),
          requestId: ctx?.requestId,
          traceId: ctx?.traceId,
          spanId: ctx?.spanId,
          tenantId: ctx?.tenantScope?.gymId,
          clientPlatform: ctx?.client.platform,
          clientVersion: ctx?.client.appVersion,
        };
      },
      serializers: {
        req: (req: { method?: string; url?: string }): Record<string, unknown> => ({
          method: req.method,
          route: getCurrentRequestContext()?.routeTemplate ?? req.url?.split('?')[0],
        }),
        res: (res: { statusCode?: number }): Record<string, unknown> => ({
          statusCode: res.statusCode,
        }),
      },
      autoLogging: true,
    },
  };
}
