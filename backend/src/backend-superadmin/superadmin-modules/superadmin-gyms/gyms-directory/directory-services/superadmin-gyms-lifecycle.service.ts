// RESPONSIBILITY: Handles gyms-directory payload building, Rule 39 status/provisioning mutations, and soft-delete (Rules 39, 53, 75).
// FLOW: SuperadminGymsOrchestratorService -> SuperadminGymsLifecycleService -> UnitOfWork -> WriteRepo.

import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';

import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';

const scrypt = promisify(scryptCallback);
const SCRYPT_KEY_LENGTH = 64;

import { TenantDbLifecycleStatus } from '@/core/constants/auth.roles.constants';
import { normalizeEmail, normalizePhone, sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';

import {
  GymAccessStatus,
  GymBillingCycle,
  GymSubscriptionState,
  SUPERADMIN_GYMS_EVENTS,
  TENANT_DB_IDENTIFIER_PATTERN,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';
import {
  SuperadminGymInvalidDbNameException,
  SuperadminGymInvalidTransitionException,
  SuperadminGymNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-exceptions/superadmin-gyms-directory.exceptions';
import { SuperadminGymsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-write.repository';

import type { SuperadminGymDomain } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-domain/superadmin-gym.domain';
import type { SuperadminGymCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gym-create.dto';
import type { SuperadminGymEmailOwnerDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gym-email-owner.dto';
import type {
  SuperadminGymProvisionDto,
  SuperadminGymStatusDto,
  SuperadminGymUpdateDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gym-mutations.dto';
import type { PlatformGymEntity } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/platform-gym.entity';
import type { CreatePlatformGymPersistenceInput } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-types/superadmin-gyms-directory.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Focused companion service keeping SuperadminGymsOrchestratorService under Rule 75 ceiling. */
@Injectable()
export class SuperadminGymsLifecycleService {
  constructor(
    private readonly encryption: AesEncryptionService,
    private readonly writeRepo: SuperadminGymsWriteRepository,
  ) {}

  /** Derives validated slug and PostgreSQL tenant DB identifier (Rule 39 & Rule 92). */
  deriveIdentifiers(rawSlugOrName: string): { slug: string; dbName: string } {
    const slug = rawSlugOrName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50);
    const dbName = `tenant_${slug.replace(/-/g, '_')}`.slice(0, 63);
    if (!TENANT_DB_IDENTIFIER_PATTERN.test(dbName)) {
      throw new SuperadminGymInvalidDbNameException();
    }
    return { slug, dbName };
  }

  /** Builds sanitized persistence payload with AES-256-GCM encrypted Aadhaar (Rule 53). */
  buildCreateInput(
    dto: SuperadminGymCreateDto,
    slug: string,
    dbName: string,
  ): CreatePlatformGymPersistenceInput {
    const isTrial = (dto.startType ?? 'TRIAL') === 'TRIAL';
    const trialDays = dto.trialDays ?? 14;
    return {
      code: `GYM-${generateUuidV4().slice(0, 8).toUpperCase()}`,
      slug,
      gymName: sanitizePlainText(dto.gymName),
      dbName,
      ownerName: sanitizePlainText(dto.ownerName),
      ownerEmail: normalizeEmail(dto.adminEmail),
      phone: normalizePhone(dto.phone),
      currency: dto.currency ?? 'INR',
      timezone: dto.timezone ?? 'Asia/Kolkata',
      billingCycle: dto.billingCycle ?? GymBillingCycle.MONTHLY,
      accessStatus: GymAccessStatus.ACTIVE,
      subscriptionState: isTrial ? GymSubscriptionState.TRIAL : GymSubscriptionState.ACTIVE,
      provisioningStatus: TenantDbLifecycleStatus.REQUESTED,
      planLabel: sanitizePlainText(dto.planId ?? (isTrial ? 'TRIAL' : 'PRO')),
      memberCount: dto.memberCount ?? 0,
      monthlyRevenueMinor: 0,
      city: dto.city ? sanitizePlainText(dto.city) : null,
      state: dto.state ? sanitizePlainText(dto.state) : null,
      address: dto.address ? sanitizePlainText(dto.address) : null,
      postalCode: dto.postalCode ? sanitizePlainText(dto.postalCode) : null,
      gstNumber: dto.gstNumber ? sanitizePlainText(dto.gstNumber) : null,
      aadhaarEncrypted: dto.aadharNumber ? this.encryption.encrypt(dto.aadharNumber) : null,
      trialEndsAt: isTrial ? new Date(Date.now() + trialDays * 86_400_000) : null,
    };
  }

  /** Hashes an owner password using memory-hard scrypt matching auth-login format (zero cross-role imports). */
  async hashTemporaryPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('base64');
    const derived = (await scrypt(password, salt, SCRYPT_KEY_LENGTH)) as Buffer;
    return `scrypt$${salt}$${derived.toString('base64')}`;
  }

  /** Builds sanitized partial update patch from SuperadminGymUpdateDto. */
  buildUpdatePatch(dto: SuperadminGymUpdateDto): QueryDeepPartialEntity<PlatformGymEntity> {
    const patch: QueryDeepPartialEntity<PlatformGymEntity> = {};
    if (dto.gymName !== undefined) patch.gymName = sanitizePlainText(dto.gymName);
    if (dto.ownerName !== undefined) patch.ownerName = sanitizePlainText(dto.ownerName);
    if (dto.phone !== undefined) patch.phone = normalizePhone(dto.phone);
    if (dto.planId !== undefined) patch.planLabel = sanitizePlainText(dto.planId);
    if (dto.memberCount !== undefined) patch.memberCount = dto.memberCount;
    if (dto.city !== undefined) patch.city = sanitizePlainText(dto.city);
    if (dto.state !== undefined) patch.state = sanitizePlainText(dto.state);
    if (dto.address !== undefined) patch.address = sanitizePlainText(dto.address);
    if (dto.postalCode !== undefined) patch.postalCode = sanitizePlainText(dto.postalCode);
    if (dto.gstNumber !== undefined) patch.gstNumber = sanitizePlainText(dto.gstNumber);
    if (dto.adminEmail !== undefined) patch.ownerEmail = normalizeEmail(dto.adminEmail);
    if (dto.planExpiresAt !== undefined) patch.trialEndsAt = new Date(dto.planExpiresAt);
    return patch;
  }

  /** Persists explicit access/subscription or combined status update plus lifecycle event, outbox, and audit. */
  async applyStatusChange(
    manager: EntityManager,
    existing: SuperadminGymDomain,
    dto: SuperadminGymStatusDto,
    actor: { userId: string; role: string },
    requestId: string,
  ): Promise<SuperadminGymDomain> {
    const patch: QueryDeepPartialEntity<PlatformGymEntity> = {};
    if (dto.status === 'SUSPENDED') {
      patch.accessStatus = GymAccessStatus.INACTIVE;
    } else if (dto.status === 'ACTIVE') {
      patch.accessStatus = GymAccessStatus.ACTIVE;
      patch.subscriptionState = GymSubscriptionState.ACTIVE;
    } else if (dto.status === 'TRIAL') {
      patch.accessStatus = GymAccessStatus.ACTIVE;
      patch.subscriptionState = GymSubscriptionState.TRIAL;
    } else if (dto.status === 'EXPIRED') {
      patch.accessStatus = GymAccessStatus.ACTIVE;
      patch.subscriptionState = GymSubscriptionState.EXPIRED;
    } else if (dto.status === 'CANCELLED') {
      patch.accessStatus = GymAccessStatus.INACTIVE;
      patch.subscriptionState = GymSubscriptionState.CANCELLED;
    }
    if (dto.accessStatus) patch.accessStatus = dto.accessStatus;
    if (dto.subscriptionState) patch.subscriptionState = dto.subscriptionState;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException({
        message: 'At least one of status, accessStatus, or subscriptionState is required.',
        error: 'VALIDATION_ERROR',
        errorCode: 'VALIDATION.DTO.FAILED',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    if (
      patch.subscriptionState === GymSubscriptionState.TRIAL &&
      existing.subscriptionState !== GymSubscriptionState.TRIAL
    ) {
      throw new SuperadminGymInvalidTransitionException(
        existing.subscriptionState,
        GymSubscriptionState.TRIAL,
      );
    }
    const row = await this.writeRepo.updateGymFields(manager, existing.id, patch);
    if (!row) throw new SuperadminGymNotFoundException(existing.id);
    await this.writeRepo.appendLifecycleEvent(manager, {
      gymId: existing.id,
      eventType: dto.accessStatus || dto.status === 'SUSPENDED' ? 'ACCESS_CHANGE' : 'STATUS_CHANGE',
      fromValue: `${existing.accessStatus}/${existing.subscriptionState}`,
      toValue: `${row.accessStatus}/${row.subscriptionState}`,
      reason: dto.reason ? sanitizePlainText(dto.reason) : null,
      note: dto.note ? sanitizePlainText(dto.note) : null,
      actorId: actor.userId,
      actorName: actor.role,
    });
    await this.writeRepo.recordEventAndAudit(manager, {
      eventName: SUPERADMIN_GYMS_EVENTS.STATUS_CHANGED,
      gymId: existing.id,
      actorId: actor.userId,
      actorRole: actor.role,
      correlationId: requestId,
      payload: { accessStatus: row.accessStatus, subscriptionState: row.subscriptionState },
    });
    return row;
  }

  /** Queues an owner email request outbox event without logging raw email/body PII (Rules 30, 113). */
  async queueOwnerEmail(
    manager: EntityManager,
    existing: SuperadminGymDomain,
    dto: SuperadminGymEmailOwnerDto,
    actor: { userId: string; role: string },
    requestId: string,
  ): Promise<void> {
    const cleanSubject = sanitizePlainText(dto.subject);
    const cleanMessage = sanitizePlainText(dto.message);
    await this.writeRepo.appendLifecycleEvent(manager, {
      gymId: existing.id,
      eventType: 'OWNER_EMAIL_QUEUED',
      fromValue: null,
      toValue: 'QUEUED',
      reason: null,
      note: `subjectLen=${cleanSubject.length}`,
      actorId: actor.userId,
      actorName: actor.role,
    });
    await this.writeRepo.recordEventAndAudit(manager, {
      eventName: SUPERADMIN_GYMS_EVENTS.OWNER_EMAIL_REQUESTED,
      gymId: existing.id,
      actorId: actor.userId,
      actorRole: actor.role,
      correlationId: requestId,
      payload: {
        gymId: existing.id,
        status: 'QUEUED',
        subjectLength: cleanSubject.length,
        messageLength: cleanMessage.length,
      },
    });
  }

  /** Validates and applies Rule 39 tenant database provisioning transition. */
  async applyProvisionTransition(
    manager: EntityManager,
    existing: SuperadminGymDomain,
    dto: SuperadminGymProvisionDto,
    actor: { userId: string; role: string },
    requestId: string,
  ): Promise<SuperadminGymDomain> {
    if (!existing.canTransitionProvisioningTo(dto.targetStatus)) {
      throw new SuperadminGymInvalidTransitionException(
        existing.provisioningStatus,
        dto.targetStatus,
      );
    }
    const attemptId = generateUuidV4();
    const row = await this.writeRepo.transitionProvisioningStatusCas(
      manager,
      dto.gymId,
      existing.provisioningStatus,
      dto.targetStatus,
    );
    if (!row) {
      throw new SuperadminGymInvalidTransitionException(
        existing.provisioningStatus,
        dto.targetStatus,
      );
    }
    await this.writeRepo.appendLifecycleEvent(manager, {
      gymId: dto.gymId,
      eventType: 'PROVISION_TRANSITION',
      fromValue: existing.provisioningStatus,
      toValue: dto.targetStatus,
      reason: null,
      note: dto.note ? sanitizePlainText(dto.note) : null,
      actorId: actor.userId,
      actorName: actor.role,
      attemptId,
    });
    await this.writeRepo.recordEventAndAudit(manager, {
      eventName: SUPERADMIN_GYMS_EVENTS.PROVISION_TRANSITIONED,
      gymId: dto.gymId,
      actorId: actor.userId,
      actorRole: actor.role,
      correlationId: requestId,
      payload: { from: existing.provisioningStatus, to: dto.targetStatus, attemptId },
    });
    return row;
  }
}
