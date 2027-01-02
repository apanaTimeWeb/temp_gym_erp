// RESPONSIBILITY: Persists and serves verified member face photos via S3StorageService (S3 or local dev fallback) with strict magic-byte validation.
// FLOW: POST/GET /api/v1/manager/members/:id/photo -> ManagerMembersDirectoryPhotoService -> S3StorageService + TENANT_DB.members.

import {
  BadRequestException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { S3StorageService } from '@/infrastructure/storage/s3-storage.service';

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_EXT: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const EXT_MIME: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
const SAFE_KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

function verifyMagicBytes(buf: Buffer, mime: string): boolean {
  if (mime === 'image/jpeg') {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
      buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
    );
  }
  if (mime === 'image/webp') {
    return (
      buf.length >= 12 &&
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
}

@Injectable()
export class ManagerMembersDirectoryPhotoService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly storage: S3StorageService,
  ) {}

  async uploadMemberPhoto(
    memberId: string,
    dataBase64: string,
    mimeType: string,
  ): Promise<{ photoUrl: string; sizeBytes: number; mimeType: string; requestId: string }> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ext = ALLOWED_MIME_EXT[mimeType];
    if (!ext) {
      throw new BadRequestException({
        message: 'Unsupported photo format. Use JPEG, PNG, or WEBP.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: 'MEMBER_PHOTO.FORMAT.INVALID',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    const cleanB64 = dataBase64.replace(/^data:[^;]+;base64,/i, '').trim();
    const buffer = Buffer.from(cleanB64, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_PHOTO_BYTES) {
      throw new BadRequestException({
        message: 'Photo size must be between 1 byte and 2 MB.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: 'MEMBER_PHOTO.SIZE.INVALID',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    if (!verifyMagicBytes(buffer, mimeType)) {
      throw new BadRequestException({
        message: 'Photo file signature does not match declared MIME type.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: 'MEMBER_PHOTO.SIGNATURE.INVALID',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const existing = (await ds.query(
      `SELECT "id" FROM "members" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, memberId],
    )) as Array<{ id: string }>;
    if (existing.length === 0) {
      throw new NotFoundException({
        message: 'Member not found.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: 'MEMBERS.RECORD.NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }

    const fileName = `${generateUuidV4()}.${ext}`;
    const objectKey = `tenants/${gymId}/members/${memberId}/${fileName}`;
    await this.storage.putBuffer(objectKey, buffer, mimeType);

    const photoUrl = `/api/v1/manager/members/${memberId}/photo?key=${encodeURIComponent(fileName)}`;
    await ds.query(
      `UPDATE "members" SET "photo_url" = $3, "updated_at" = now() WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL`,
      [gymId, memberId, photoUrl],
    );
    return { photoUrl, sizeBytes: buffer.length, mimeType, requestId };
  }

  async getMemberPhoto(memberId: string, key?: string): Promise<{ buffer: Buffer; mimeType: string }> {
    const gymId = this.tenantContext.getGymId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.query(
      `SELECT "photo_url" FROM "members" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, memberId],
    )) as Array<{ photo_url: string | null }>;
    const row = rows[0];
    if (!row || !row.photo_url) {
      throw new NotFoundException({
        message: 'Member photo not found.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: 'MEMBER_PHOTO.NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }

    const storedMatch = /[?&]key=([^&]+)/.exec(row.photo_url);
    const storedKey = storedMatch?.[1] ? decodeURIComponent(storedMatch[1]) : '';
    const requestedKey = key?.trim() ?? '';
    const fileName = requestedKey || storedKey;
    if (!SAFE_KEY_PATTERN.test(fileName) || (requestedKey && storedKey && requestedKey !== storedKey)) {
      throw new NotFoundException({
        message: 'Member photo key is invalid.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: 'MEMBER_PHOTO.NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }

    const ext = fileName.split('.').pop()?.toLowerCase() ?? 'jpg';
    const mimeType = EXT_MIME[ext] ?? 'image/jpeg';
    const objectKey = `tenants/${gymId}/members/${memberId}/${fileName}`;
    const buffer = await this.storage.getBuffer(objectKey);
    return { buffer, mimeType };
  }
}
