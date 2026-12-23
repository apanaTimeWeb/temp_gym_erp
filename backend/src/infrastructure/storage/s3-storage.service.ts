// RESPONSIBILITY: Wraps private S3 object storage with UUID keys and short-lived pre-signed URLs (Rules 65, 110, 122).
// FLOW: File upload/export service -> S3StorageService -> private S3 bucket (never local disk or original filename).

import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { HttpStatus, Injectable, InternalServerErrorException } from '@nestjs/common';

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

  constructor(private readonly appConfig: AppConfigService) {
    this.bucket = this.appConfig.get('S3_BUCKET');
    const endpoint = this.appConfig.get('S3_ENDPOINT');
    const accessKeyId = this.appConfig.get('S3_ACCESS_KEY_ID');
    const secretAccessKey = this.appConfig.get('S3_SECRET_ACCESS_KEY');

    this.client = new S3Client({
      region: this.appConfig.get('S3_REGION'),
      ...(endpoint ? { endpoint, forcePathStyle: true } : {}),
      ...(accessKeyId && secretAccessKey
        ? { credentials: { accessKeyId, secretAccessKey } }
        : {}),
    });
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
    const safeExt = extension.replace(/[^a-z0-9]/gi, '').toLowerCase();
    const objectKey = `${prefix}/${generateUuidV4()}${safeExt ? `.${safeExt}` : ''}`;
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

  private throwStorageError(message: string): never {
    throw new InternalServerErrorException({
      message,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: CORE_ERROR_CODES.INFRA_STORAGE_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}
