// RESPONSIBILITY: Unit tests for EmailDeliveryService dev-sink bounds, production guards, SMTP address validation, TLS auth enforcement, and premature close handling.

import { EventEmitter } from 'node:events';
import net from 'node:net';

import { EmailDeliveryService } from '@/infrastructure/email/email-delivery.service';

import type { AppConfigService } from '@/core/config/app-config.service';

function buildConfig(overrides: {
  isProd?: boolean;
  smtpHost?: string;
  smtpPort?: number;
  smtpSecure?: boolean;
  smtpUser?: string;
  smtpPass?: string;
  smtpFrom?: string;
} = {}): AppConfigService {
  const values: Record<string, unknown> = {
    SMTP_HOST: overrides.smtpHost ?? '',
    SMTP_PORT: overrides.smtpPort ?? 465,
    SMTP_SECURE: overrides.smtpSecure ?? true,
    SMTP_USER: overrides.smtpUser ?? '',
    SMTP_PASS: overrides.smtpPass ?? '',
    SMTP_FROM: overrides.smtpFrom ?? 'noreply@smartgym360.test',
  };
  return {
    get: jest.fn((key: string) => values[key]),
    isProduction: jest.fn(() => Boolean(overrides.isProd)),
  } as unknown as AppConfigService;
}

class FakeSocket extends EventEmitter {
  setTimeout = jest.fn();
  write = jest.fn();
  destroy = jest.fn();
}

describe('EmailDeliveryService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('drops email safely in production when SMTP_HOST is unset and keeps devSink empty', async () => {
    const svc = new EmailDeliveryService(buildConfig({ isProd: true, smtpHost: '' }));
    const res = await svc.sendEmail({ to: 'a@b.com', subject: 'Reset', text: 'OTP 123456' });
    expect(res).toEqual({ delivered: false, transport: 'dev_sink' });
    expect(svc.getDevSink()).toEqual([]);
  });

  it('bounds non-prod dev sink to 100 entries', async () => {
    const svc = new EmailDeliveryService(buildConfig({ isProd: false, smtpHost: '' }));
    for (let i = 0; i < 105; i += 1) {
      await svc.sendEmail({ to: `u${i}@b.com`, subject: `S${i}`, text: 'body' });
    }
    const sink = svc.getDevSink();
    expect(sink).toHaveLength(100);
    expect(sink[0]?.subject).toBe('S5');
    expect(sink[99]?.subject).toBe('S104');
  });

  it('rejects SMTP header/address injection attempts before opening any socket', async () => {
    const connSpy = jest.spyOn(net, 'createConnection');
    const svc = new EmailDeliveryService(buildConfig({ smtpHost: 'smtp.test', smtpSecure: false }));
    await expect(
      svc.sendEmail({ to: 'a@b.com> <evil@c.com', subject: 'Hi', text: 'body' }),
    ).rejects.toThrow('Invalid SMTP recipient address.');
    await expect(
      svc.sendEmail({ to: 'a@b.com\r\nBcc:evil@c.com', subject: 'Hi', text: 'body' }),
    ).rejects.toThrow('Invalid SMTP recipient address.');
    expect(connSpy).not.toHaveBeenCalled();
  });

  it('refuses plaintext AUTH LOGIN in production when SMTP_SECURE is false', async () => {
    const connSpy = jest.spyOn(net, 'createConnection');
    const svc = new EmailDeliveryService(
      buildConfig({
        isProd: true,
        smtpHost: 'smtp.test',
        smtpSecure: false,
        smtpUser: 'user',
        smtpPass: 'pass',
      }),
    );
    await expect(
      svc.sendEmail({ to: 'a@b.com', subject: 'Hi', text: 'body' }),
    ).rejects.toThrow('SMTP authentication requires TLS');
    expect(connSpy).not.toHaveBeenCalled();
  });

  it('rejects promptly when SMTP socket closes prematurely instead of waiting for timeout', async () => {
    const fake = new FakeSocket();
    jest.spyOn(net, 'createConnection').mockReturnValue(fake as unknown as net.Socket);
    const svc = new EmailDeliveryService(buildConfig({ smtpHost: 'smtp.test', smtpSecure: false }));

    const pending = svc.sendEmail({ to: 'user@example.com', subject: 'Test\r\nInject', text: '.dotline' });
    fake.emit('data', Buffer.from('220 ready\r\n'));
    fake.emit('close');

    await expect(pending).rejects.toThrow('SMTP connection closed prematurely');
    expect(fake.destroy).toHaveBeenCalledTimes(1);
  });
});
