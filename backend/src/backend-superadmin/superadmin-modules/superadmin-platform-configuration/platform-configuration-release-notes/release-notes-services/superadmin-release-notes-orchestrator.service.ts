// RESPONSIBILITY: Orchestrates idempotent release-note create, update, and soft-delete inside UnitOfWork (Rules 8A.1, 75, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork -> ReadRepo/WriteRepo -> ApiSuccess.

import { HttpStatus, Injectable } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_RELEASE_NOTES_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-constants/superadmin-release-notes.constants';
import {
  isPgUniqueViolation,
  resolvePublishedAt,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-domain/superadmin-release-notes.domain';
import {
  SuperadminReleaseNoteDuplicateVersionException,
  SuperadminReleaseNoteInvalidPayloadException,
  SuperadminReleaseNoteNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-exceptions/superadmin-release-notes.exceptions';
import { SuperadminReleaseNotesMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-mappers/superadmin-release-notes.mapper';
import { SuperadminReleaseNotesReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-repositories/superadmin-release-notes-read.repository';
import { SuperadminReleaseNotesWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-repositories/superadmin-release-notes-write.repository';

import type { SuperadminReleaseNoteCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-dto/superadmin-release-notes-create.dto';
import type { SuperadminReleaseNoteUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-dto/superadmin-release-notes-update.dto';
import type {
  IdempotentReleaseNotesResult,
  ReleaseNoteWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-types/superadmin-release-notes.types';

/** Command orchestrator protecting all 3 release-note mutations with durable PG idempotency. */
@Injectable()
export class SuperadminReleaseNotesOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: SuperadminReleaseNotesReadRepository,
    private readonly writeRepo: SuperadminReleaseNotesWriteRepository,
  ) {}

  private ok<T>(
    message: string,
    data: T,
    requestId: string,
    statusCode = HttpStatus.OK,
  ): Omit<IdempotentReleaseNotesResult<T>, 'replayed'> {
    return { statusCode, body: { success: true as const, message, data, requestId } };
  }

  /** Creates and optionally publishes one release note (race-safe 23505 -> 409). */
  async createNote(
    dto: SuperadminReleaseNoteCreateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentReleaseNotesResult<ReleaseNoteWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const version = sanitizePlainText(dto.version).trim();
    const title = sanitizePlainText(dto.title).trim();
    const content = sanitizePlainText(dto.content).trim();
    if (!version || !title || !content) {
      throw new SuperadminReleaseNoteInvalidPayloadException(
        'Release note version, title, and content cannot be blank.',
      );
    }
    const publishedAt = resolvePublishedAt(dto.isPublished, dto.date);

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/release-notes',
        idempotencyKey,
        payload: { version, title, content, isPublished: publishedAt !== null },
      },
      async () => {
        if (await this.readRepo.existsActiveVersion(version)) {
          throw new SuperadminReleaseNoteDuplicateVersionException(version);
        }
        try {
          const created = await this.unitOfWork.execute(dataSource, async (session) => {
            const noteId = await this.writeRepo.createNote(session.manager, {
              version,
              title,
              body: content,
              publishedAt,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: SUPERADMIN_RELEASE_NOTES_EVENTS.CREATED,
              noteId,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              payload: {
                noteId,
                version,
                titleLength: title.length,
                isPublished: publishedAt !== null,
              },
            });
            const row = await this.readRepo.findActiveById(noteId, session.manager);
            if (!row) throw new SuperadminReleaseNoteNotFoundException(noteId);
            return row;
          });
          return this.ok(
            'Release note published successfully.',
            SuperadminReleaseNotesMapper.toWire(created),
            requestId,
            HttpStatus.CREATED,
          );
        } catch (err) {
          if (isPgUniqueViolation(err)) {
            throw new SuperadminReleaseNoteDuplicateVersionException(version);
          }
          throw err;
        }
      },
    );
  }

  /** Updates one release note atomically under FOR UPDATE (duplicate version -> 409). */
  async updateNote(
    noteId: string,
    dto: SuperadminReleaseNoteUpdateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentReleaseNotesResult<ReleaseNoteWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const nextVersion =
      dto.version !== undefined ? sanitizePlainText(dto.version).trim() : undefined;
    const nextTitle = dto.title !== undefined ? sanitizePlainText(dto.title).trim() : undefined;
    const nextBody = dto.content !== undefined ? sanitizePlainText(dto.content).trim() : undefined;
    const hasUpdateField =
      dto.version !== undefined ||
      dto.title !== undefined ||
      dto.content !== undefined ||
      dto.date !== undefined ||
      dto.isPublished !== undefined;
    if (!hasUpdateField) {
      throw new SuperadminReleaseNoteInvalidPayloadException(
        'At least one release note field must be provided to update.',
      );
    }
    if (
      (nextVersion !== undefined && !nextVersion) ||
      (nextTitle !== undefined && !nextTitle) ||
      (nextBody !== undefined && !nextBody)
    ) {
      throw new SuperadminReleaseNoteInvalidPayloadException(
        'Release note version, title, and content cannot be blank.',
      );
    }

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `PATCH /api/v1/superadmin/release-notes/${noteId}`,
        idempotencyKey,
        payload: { noteId, ...dto },
      },
      async () => {
        if (
          nextVersion !== undefined &&
          (await this.readRepo.existsActiveVersion(nextVersion, noteId))
        ) {
          throw new SuperadminReleaseNoteDuplicateVersionException(nextVersion);
        }
        try {
          const updated = await this.unitOfWork.execute(dataSource, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, noteId);
            if (!locked) throw new SuperadminReleaseNoteNotFoundException(noteId);
            const publishedAt =
              dto.isPublished !== undefined || dto.date !== undefined
                ? resolvePublishedAt(dto.isPublished ?? locked.published_at !== null, dto.date)
                : undefined;
            await this.writeRepo.updateNote(session.manager, noteId, {
              version: nextVersion,
              title: nextTitle,
              body: nextBody,
              publishedAt,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: SUPERADMIN_RELEASE_NOTES_EVENTS.UPDATED,
              noteId,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              payload: {
                noteId,
                version: nextVersion ?? locked.version,
                updatedFields: Object.keys(dto),
              },
            });
            const row = await this.readRepo.findActiveById(noteId, session.manager);
            if (!row) throw new SuperadminReleaseNoteNotFoundException(noteId);
            return row;
          });
          return this.ok(
            'Release note updated successfully.',
            SuperadminReleaseNotesMapper.toWire(updated),
            requestId,
          );
        } catch (err) {
          if (isPgUniqueViolation(err)) {
            throw new SuperadminReleaseNoteDuplicateVersionException(nextVersion ?? noteId);
          }
          throw err;
        }
      },
    );
  }

  /** Soft-deletes one release note returning data: null matching FE DeleteDataSchema. */
  async deleteNote(
    noteId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentReleaseNotesResult<null>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `DELETE /api/v1/superadmin/release-notes/${noteId}`,
        idempotencyKey,
        payload: { noteId, op: 'DELETE' },
      },
      async () => {
        await this.unitOfWork.execute(dataSource, async (session) => {
          const locked = await this.writeRepo.lockActiveById(session.manager, noteId);
          if (!locked) throw new SuperadminReleaseNoteNotFoundException(noteId);
          await this.writeRepo.softDeleteNote(session.manager, noteId);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_RELEASE_NOTES_EVENTS.DELETED,
            noteId,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: { noteId, version: locked.version },
          });
        });
        return this.ok('Release note deleted successfully.', null, requestId);
      },
    );
  }
}
