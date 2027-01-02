// RESPONSIBILITY: Wraps private S3 object storage with UUID keys and short-lived pre-signed URLs (Rules 65, 110, 122).
// FLOW: File upload/export service -> S3StorageService -> private S3 bucket (never local disk or original filename).

import fs from 'node:fs/promises';
import path from 'node:path';

import { HttpStatus, Injectable, InternalServerErrorException } from '@nestjs/common';

import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { AppConfigService } from '@/core/config/app-config.service';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

/** Result returned when issuing a short-lived upload pre-signed URL (Rule 122). */
export interface PresignedUploadTarget {
  readonly objectKey: string;
  readonly uploadUrl: string;
  readonly expiresInSeconds: number;
}

/**
 * Private S3/S3-compatible object storage adapter.
 * Original user filenames are discarded and replaced with UUIDv4 storage keys (Rules 65 & 122).
 */
@Injectable()
export class S3StorageService {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly s3Configured: boolean;
  private readonly localRoot: string;

  constructor(private readonly appConfig: AppConfigService) {
    this.bucket = this.appConfig.get('S3_BUCKET');
    const endpoint = this.appConfig.get('S3_ENDPOINT');
    const accessKeyId = this.appConfig.get('S3_ACCESS_KEY_ID');
    const secretAccessKey = this.appConfig.get('S3_SECRET_ACCESS_KEY');
    this.s3Configured = Boolean(accessKeyId.trim() && secretAccessKey.trim());
    this.localRoot = path.resolve(process.cwd(), '.storage');

    this.client = new S3Client({
      region: this.appConfig.get('S3_REGION'),
      ...(endpoint ? { endpoint, forcePathStyle: true } : {}),
      ...(accessKeyId && secretAccessKey ? { credentials: { accessKeyId, secretAccessKey } } : {}),
    });
  }

  private shouldUseLocalFallback(): boolean {
    return (
      !this.s3Configured &&
      !this.appConfig.isProduction() &&
      this.appConfig.get('LOCAL_STORAGE_FALLBACK_ENABLED')
    );
  }

  private assertSafePrefix(prefix: string): string {
    const clean = prefix.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (!clean || clean.includes('..') || clean.includes(':') || this.hasControlChar(clean)) {
      this.throwStorageError('Invalid storage object prefix.');
    }
    return clean;
  }

  private hasControlChar(value: string): boolean {
    for (let i = 0; i < value.length; i += 1) {
      const code = value.charCodeAt(i);
      if (code < 32 || code === 127) return true;
    }
    return false;
  }

  private resolveSafeLocalPath(objectKey: string): string {
    const normalized = objectKey.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!normalized || normalized.includes('..') || normalized.includes(':') || this.hasControlChar(normalized)) {
      this.throwStorageError('Invalid storage object key.');
    }
    const target = path.resolve(this.localRoot, normalized);
    if (!target.startsWith(`${this.localRoot}${path.sep}`)) {
      this.throwStorageError('Invalid storage object path.');
    }
    return target;
  }

  /** Returns true when real S3/R2/GCS credentials are present. */
  isS3Configured(): boolean {
    return this.s3Configured;
  }

  /**
   * Generates a private UUID-keyed pre-signed upload URL valid for S3_SIGNED_URL_TTL_SECONDS (Rule 122).
   *
   * @param prefix - Safe namespace prefix (e.g. "tenants/{gymId}/uploads").
   * @param contentType - Verified MIME type (e.g. "image/webp", "application/pdf").
   * @param extension - Safe normalized extension without leading dot (e.g. "webp").
   */
  async createPresignedUploadUrl(
    prefix: string,
    contentType: string,
    extension: string,
  ): Promise<PresignedUploadTarget> {
    const safePrefix = this.assertSafePrefix(prefix);
    const safeExt = extension.replace(/[^a-z0-9]/gi, '').toLowerCase();
    const objectKey = `${safePrefix}/${generateUuidV4()}${safeExt ? `.${safeExt}` : ''}`;
    const expiresInSeconds = this.appConfig.get('S3_SIGNED_URL_TTL_SECONDS');

    try {
      const command = new PutObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
        ContentType: contentType,
      });
      const uploadUrl = await getSignedUrl(this.client, command, { expiresIn: expiresInSeconds });
      return { objectKey, uploadUrl, expiresInSeconds };
    } catch {
      this.throwStorageError('Unable to issue upload authorization URL.');
    }
  }

  /**
   * Generates a short-lived pre-signed download URL (15m default; pass export TTL for Rule 110 ZIPs).
   */
  async createPresignedDownloadUrl(objectKey: string, ttlSeconds?: number): Promise<string> {
    const expiresIn = ttlSeconds ?? this.appConfig.get('S3_SIGNED_URL_TTL_SECONDS');
    try {
      const command = new GetObjectCommand({ Bucket: this.bucket, Key: objectKey });
      return await getSignedUrl(this.client, command, { expiresIn });
    } catch {
      this.throwStorageError('Unable to issue download authorization URL.');
    }
  }

  /**
   * Uploads a binary buffer directly to private S3 under a UUID object key (e.g. Rule 110 export ZIPs).
   */
  async putBuffer(objectKey: string, body: Buffer, contentType: string): Promise<void> {
    if (this.shouldUseLocalFallback()) {
      try {
        const target = this.resolveSafeLocalPath(objectKey);
        await fs.mkdir(path.dirname(target), { recursive: true });
        await fs.writeFile(target, body);
        return;
      } catch (err) {
        if (err instanceof InternalServerErrorException) throw err;
        this.throwStorageError('Failed to persist object to local storage fallback.');
      }
    }
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: objectKey,
          Body: body,
          ContentType: contentType,
        }),
      );
    } catch {
      this.throwStorageError('Failed to persist object to private storage.');
    }
  }

  /** Reads a binary object buffer from private S3 or the local dev storage fallback. */
  async getBuffer(objectKey: string): Promise<Buffer> {
    if (this.shouldUseLocalFallback()) {
      try {
        const target = this.resolveSafeLocalPath(objectKey);
        return await fs.readFile(target);
      } catch (err) {
        if (err instanceof InternalServerErrorException) throw err;
        this.throwStorageError('Requested object was not found in local storage fallback.');
      }
    }
    try {
      const response = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: objectKey }),
      );
      if (!response.Body) this.throwStorageError('Empty object body returned from storage.');
      const bytes = await response.Body.transformToByteArray();
      return Buffer.from(bytes);
    } catch (err) {
      if (err instanceof InternalServerErrorException) throw err;
      this.throwStorageError('Failed to read object from private storage.');
    }
  }

  private throwStorageError(message: string): never {
    throw new InternalServerErrorException({
      message,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: CORE_ERROR_CODES.INFRA_STORAGE_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}
