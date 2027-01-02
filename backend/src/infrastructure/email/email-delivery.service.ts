// RESPONSIBILITY: Pluggable email delivery adapter supporting native SMTP (TLS) or safe dev/test outbox sink when SMTP_HOST is unset.
// FLOW: AuthPasswordResetService / Notifications -> EmailDeliveryService.sendEmail(...) -> SMTP server or dev sink.

import net from 'node:net';
import tls from 'node:tls';

import { Injectable, Logger } from '@nestjs/common';

import { AppConfigService } from '@/core/config/app-config.service';

export interface OutgoingEmail {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
}

export interface EmailSendResult {
  readonly delivered: boolean;
  readonly transport: 'smtp' | 'dev_sink';
}

const SIMPLE_EMAIL_PATTERN = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/;
const SMTP_TIMEOUT_MS = 10_000;
const MAX_DEV_SINK_SIZE = 100;

function stripControlChars(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    out += code < 32 || code === 127 ? ' ' : value[i];
  }
  return out.replace(/\s+/g, ' ').trim();
}

function assertSafeAddress(raw: string, label: string): string {
  const clean = stripControlChars(raw);
  if (!SIMPLE_EMAIL_PATTERN.test(clean) || clean !== raw.trim()) {
    throw new Error(`Invalid SMTP ${label} address.`);
  }
  return clean;
}

/**
 * Zero-dependency email adapter that uses real SMTP when `SMTP_HOST` is set
 * and falls back safely to a bounded in-memory sink in local/dev environments.
 */
@Injectable()
export class EmailDeliveryService {
  private readonly logger = new Logger(EmailDeliveryService.name);
  private readonly devSink: Array<OutgoingEmail & { sentAt: string }> = [];

  constructor(private readonly appConfig: AppConfigService) {}

  isSmtpConfigured(): boolean {
    return this.appConfig.get('SMTP_HOST').trim().length > 0;
  }

  /** Returns recent dev-sink emails strictly when running outside production (for local E2E checks). */
  getDevSink(): ReadonlyArray<OutgoingEmail & { sentAt: string }> {
    return this.appConfig.isProduction() ? [] : [...this.devSink];
  }

  async sendEmail(email: OutgoingEmail): Promise<EmailSendResult> {
    if (!this.isSmtpConfigured()) {
      if (this.appConfig.isProduction()) {
        this.logger.error('SMTP_HOST is not configured in production; email dropped.');
        return { delivered: false, transport: 'dev_sink' };
      }
      this.devSink.push({ ...email, sentAt: new Date().toISOString() });
      if (this.devSink.length > MAX_DEV_SINK_SIZE) this.devSink.shift();
      this.logger.log(`[DEV_EMAIL_SINK] queued=true subjectLen=${email.subject.length}`);
      return { delivered: true, transport: 'dev_sink' };
    }

    const host = this.appConfig.get('SMTP_HOST').trim();
    const port = this.appConfig.get('SMTP_PORT');
    const secure = this.appConfig.get('SMTP_SECURE');
    const user = this.appConfig.get('SMTP_USER');
    const pass = this.appConfig.get('SMTP_PASS');
    const from = assertSafeAddress(this.appConfig.get('SMTP_FROM'), 'from');
    const safeTo = assertSafeAddress(email.to, 'recipient');

    if (this.appConfig.isProduction() && user && pass && !secure) {
      throw new Error('SMTP authentication requires TLS (SMTP_SECURE=true) in production.');
    }

    await this.sendViaRawSmtp({
      host,
      port,
      secure,
      user,
      pass,
      from,
      email: { ...email, to: safeTo },
    });
    return { delivered: true, transport: 'smtp' };
  }

  private sendViaRawSmtp(cfg: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
    from: string;
    email: OutgoingEmail;
  }): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = cfg.secure
        ? tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host, rejectUnauthorized: true })
        : net.createConnection({ host: cfg.host, port: cfg.port });
      socket.setTimeout(SMTP_TIMEOUT_MS);

      const safeSubject = stripControlChars(cfg.email.subject);
      const commands = [
        `EHLO smartgym360.local`,
        ...(cfg.user && cfg.pass
          ? [
              'AUTH LOGIN',
              Buffer.from(cfg.user, 'utf8').toString('base64'),
              Buffer.from(cfg.pass, 'utf8').toString('base64'),
            ]
          : []),
        `MAIL FROM:<${cfg.from}>`,
        `RCPT TO:<${cfg.email.to}>`,
        'DATA',
        [
          `From: <${cfg.from}>`,
          `To: <${cfg.email.to}>`,
          `Subject: ${safeSubject}`,
          'MIME-Version: 1.0',
          'Content-Type: text/plain; charset=utf-8',
          '',
          cfg.email.text.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..'),
          '.',
        ].join('\r\n'),
        'QUIT',
      ];

      let step = -1;
      let buffer = '';
      let settled = false;
      const cleanup = (err?: Error): void => {
        if (settled) return;
        settled = true;
        socket.removeAllListeners();
        socket.destroy();
        if (err) reject(err);
        else resolve();
      };

      socket.on('timeout', () => cleanup(new Error('SMTP timeout')));
      socket.on('error', (err) => cleanup(err));
      socket.on('close', () => cleanup(new Error('SMTP connection closed prematurely')));
      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        const lines = buffer.split('\r\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!/^\d{3} /.test(line)) continue;
          const code = Number(line.slice(0, 3));
          if (code >= 400) {
            cleanup(new Error(`SMTP error ${code}`));
            return;
          }
          step += 1;
          if (step < commands.length) {
            socket.write(`${commands[step]}\r\n`);
          } else {
            cleanup();
            return;
          }
        }
      });
    });
  }
}
