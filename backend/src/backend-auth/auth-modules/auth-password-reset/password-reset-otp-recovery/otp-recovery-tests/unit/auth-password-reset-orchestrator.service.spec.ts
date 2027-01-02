// RESPONSIBILITY: Unit regression suite covering non-enumeration, durable OTP lockout, single-use grant, TX ordering, and session/refresh/push revocation.
// FLOW: Jest -> AuthPasswordResetOrchestratorService with mocked MasterDataSourceProvider, UnitOfWorkService, repos, and EmailDeliveryService.

import {
  AuthPasswordResetOtpInvalidException,
  AuthPasswordResetTokenInvalidException,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-exceptions/auth-password-reset-otp-recovery.exceptions';
import { AuthPasswordResetCryptoService } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-services/auth-password-reset-crypto.service';
import { AuthPasswordResetOrchestratorService } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-services/auth-password-reset-orchestrator.service';
import {
  FIXTURE_CHALLENGE_ID,
  FIXTURE_REQUEST_ID,
  FIXTURE_RESET_USER,
  buildFixtureChallenge,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-tests/fixtures/auth-password-reset-otp-recovery.fixtures';
import { runAuthPasswordResetHarness } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-tests/harness/auth-password-reset-otp-recovery.harness';

import type { AuthPasswordResetReadRepository } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-repositories/auth-password-reset-read.repository';
import type { AuthPasswordResetWriteRepository } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-repositories/auth-password-reset-write.repository';
import type { AppConfigService } from '@/core/config/app-config.service';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { EmailDeliveryService } from '@/infrastructure/email/email-delivery.service';
import type { DataSource, EntityManager } from 'typeorm';

interface SutContext {
  service: AuthPasswordResetOrchestratorService;
  readRepo: jest.Mocked<AuthPasswordResetReadRepository>;
  writeRepo: jest.Mocked<AuthPasswordResetWriteRepository>;
  emailDelivery: EmailDeliveryService;
  events: string[];
}

describe('AuthPasswordResetOrchestratorService', () => {
  const crypto = new AuthPasswordResetCryptoService();

  function buildSut(opts?: { smtpConfigured?: boolean; isProd?: boolean }): SutContext {
    const events: string[] = [];
    const manager = {} as EntityManager;
    const dataSource = {} as DataSource;

    const masterDb = {
      getDataSource: jest.fn().mockResolvedValue(dataSource),
    } as unknown as MasterDataSourceProvider;

    const unitOfWork = {
      execute: jest.fn(async (_ds, work: (s: { manager: EntityManager; onAfterCommit: () => void }) => Promise<unknown>) => {
        events.push('tx:start');
        const out = await work({ manager, onAfterCommit: () => undefined });
        events.push('tx:commit');
        return out;
      }),
    } as unknown as UnitOfWorkService;

    const tenantContext = {
      getRequestId: jest.fn().mockReturnValue(FIXTURE_REQUEST_ID),
    } as unknown as TenantContextService;

    const emailDelivery = {
      isSmtpConfigured: jest.fn().mockReturnValue(opts?.smtpConfigured ?? false),
      sendEmail: jest.fn(async () => {
        events.push('email:send');
        return { delivered: true, transport: (opts?.smtpConfigured ? 'smtp' : 'dev_sink') as 'smtp' | 'dev_sink' };
      }),
    } as unknown as EmailDeliveryService;

    const appConfig = {
      isProduction: jest.fn().mockReturnValue(opts?.isProd ?? false),
    } as unknown as AppConfigService;

    const readRepo = {
      findActiveUserByEmail: jest.fn(),
      findLatestOtpChallengeForUpdate: jest.fn(),
      findLatestResetGrantForUpdate: jest.fn(),
    } as unknown as jest.Mocked<AuthPasswordResetReadRepository>;

    const writeRepo = {
      replaceActiveChallenge: jest.fn().mockResolvedValue(undefined),
      consumeChallenge: jest.fn().mockResolvedValue(undefined),
      recordFailedOtpAttempt: jest.fn().mockResolvedValue(undefined),
      promoteChallengeToGrant: jest.fn().mockResolvedValue(true),
      completeResetAtomically: jest.fn().mockResolvedValue(true),
    } as unknown as jest.Mocked<AuthPasswordResetWriteRepository>;

    const service = new AuthPasswordResetOrchestratorService(
      masterDb,
      unitOfWork,
      tenantContext,
      emailDelivery,
      appConfig,
      crypto,
      readRepo,
      writeRepo,
    );

    return { service, readRepo, writeRepo, emailDelivery, events };
  }

  it('returns identical transport & message for unknown and known emails (no enumeration leak)', async () => {
    const { service, readRepo, emailDelivery } = buildSut({ smtpConfigured: true, isProd: true });
    readRepo.findActiveUserByEmail.mockResolvedValueOnce(null).mockResolvedValueOnce(FIXTURE_RESET_USER);

    const unknownRes = await service.requestOtp('ghost@smartgym360.test');
    const knownRes = await service.requestOtp(FIXTURE_RESET_USER.email);

    expect(unknownRes.data.transport).toBe('smtp');
    expect(knownRes.data.transport).toBe('smtp');
    expect(unknownRes.message).toBe(knownRes.message);
    expect(unknownRes.requestId).toBe(FIXTURE_REQUEST_ID);
    expect(knownRes.requestId).toBe(FIXTURE_REQUEST_ID);
    expect(emailDelivery.sendEmail).toHaveBeenCalledTimes(1);
  });

  it('persists OTP challenge before sending email outside the DB transaction (Rule 22)', async () => {
    const { service, readRepo, writeRepo, events } = buildSut();
    readRepo.findActiveUserByEmail.mockResolvedValue(FIXTURE_RESET_USER);

    await service.requestOtp(FIXTURE_RESET_USER.email);

    expect(writeRepo.replaceActiveChallenge).toHaveBeenCalledTimes(1);
    expect(events).toEqual(['tx:start', 'tx:commit', 'email:send']);
  });

  it('increments durable attempts and rejects on wrong OTP', async () => {
    const { service, readRepo, writeRepo } = buildSut();
    const email = FIXTURE_RESET_USER.email;
    readRepo.findLatestOtpChallengeForUpdate.mockResolvedValue(
      buildFixtureChallenge({
        emailHash: crypto.sha256Hex(email),
        otpHash: crypto.sha256Hex(`${email}:654321`),
        attempts: 1,
      }),
    );

    await expect(service.verifyOtp(email, '111111')).rejects.toBeInstanceOf(
      AuthPasswordResetOtpInvalidException,
    );
    expect(writeRepo.recordFailedOtpAttempt).toHaveBeenCalledWith(expect.anything(), FIXTURE_CHALLENGE_ID, 5);
  });

  it('consumes expired or exhausted challenges without promoting a grant', async () => {
    const { service, readRepo, writeRepo } = buildSut();
    const email = FIXTURE_RESET_USER.email;
    readRepo.findLatestOtpChallengeForUpdate.mockResolvedValue(
      buildFixtureChallenge({
        emailHash: crypto.sha256Hex(email),
        otpHash: crypto.sha256Hex(`${email}:654321`),
        attempts: 5,
      }),
    );

    await expect(service.verifyOtp(email, '654321')).rejects.toBeInstanceOf(
      AuthPasswordResetOtpInvalidException,
    );
    expect(writeRepo.consumeChallenge).toHaveBeenCalledWith(expect.anything(), FIXTURE_CHALLENGE_ID);
    expect(writeRepo.promoteChallengeToGrant).not.toHaveBeenCalled();
  });

  it('promotes valid OTP to a single-use reset token with real requestId', async () => {
    const { service, readRepo, writeRepo } = buildSut();
    const email = FIXTURE_RESET_USER.email;
    readRepo.findLatestOtpChallengeForUpdate.mockResolvedValue(
      buildFixtureChallenge({
        emailHash: crypto.sha256Hex(email),
        otpHash: crypto.sha256Hex(`${email}:654321`),
      }),
    );

    const res = await service.verifyOtp(email, '654321');
    expect(res.success).toBe(true);
    expect(res.requestId).toBe(FIXTURE_REQUEST_ID);
    expect(res.data.resetToken).toHaveLength(64);
    expect(res.data.expiresInSeconds).toBe(600);
    expect(writeRepo.promoteChallengeToGrant).toHaveBeenCalledTimes(1);
  });

  it('completes reset atomically and rejects replayed or invalid tokens', async () => {
    const { service, readRepo, writeRepo } = buildSut();
    const email = FIXTURE_RESET_USER.email;
    const token = crypto.generateResetToken();
    readRepo.findLatestResetGrantForUpdate.mockResolvedValue(
      buildFixtureChallenge({
        emailHash: crypto.sha256Hex(email),
        otpHash: null,
        resetTokenHash: crypto.sha256Hex(`${email}:${token}`),
      }),
    );

    const okRes = await service.confirmReset(email, token, 'NewStrongPass#2027');
    expect(okRes.success).toBe(true);
    expect(okRes.data).toBeNull();
    expect(okRes.requestId).toBe(FIXTURE_REQUEST_ID);
    expect(writeRepo.completeResetAtomically).toHaveBeenCalledTimes(1);

    writeRepo.completeResetAtomically.mockResolvedValueOnce(false);
    await expect(service.confirmReset(email, token, 'AnotherPass#2027')).rejects.toBeInstanceOf(
      AuthPasswordResetTokenInvalidException,
    );
  });

  it('validates all 8 canonical mock harness scenarios', () => {
    const harnessResults = runAuthPasswordResetHarness();
    expect(Object.keys(harnessResults)).toHaveLength(8);
    expect(Object.values(harnessResults).every(Boolean)).toBe(true);
  });
});
