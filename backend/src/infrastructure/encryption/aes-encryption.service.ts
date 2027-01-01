// RESPONSIBILITY: Provides application-layer AES-256-GCM encryption for sensitive PII fields at rest (Rule 53).
// FLOW: Service/Repository -> AesEncryptionService.encrypt()/decrypt() -> key-versioned ciphertext stored in PostgreSQL.

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

import { HttpStatus, Injectable, InternalServerErrorException } from '@nestjs/common';

import { AppConfigService } from '@/core/config/app-config.service';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTE_LENGTH = 12;
const KEY_BYTE_LENGTH = 32;

/**
 * Application-layer AES-256-GCM encryption service for Aadhaar, bank accounts, and medical notes (Rule 53).
 * Wire format: `{keyVersion}:{ivBase64}:{authTagBase64}:{ciphertextBase64}` supporting future key rotation.
 */
@Injectable()
export class AesEncryptionService {
  private readonly key: Buffer;
  private readonly keyVersion: string;

  constructor(private readonly appConfig: AppConfigService) {
    this.keyVersion = this.appConfig.get('ENCRYPTION_KEY_VERSION');
    const decoded = Buffer.from(this.appConfig.get('ENCRYPTION_KEY_BASE64'), 'base64');
    if (decoded.length !== KEY_BYTE_LENGTH) {
      throw new Error(
        `Fatal encryption config error: ENCRYPTION_KEY_BASE64 must decode to exactly ${KEY_BYTE_LENGTH} bytes.`,
      );
    }
    this.key = decoded;
  }

  /**
   * Encrypts a UTF-8 plaintext string using a fresh random 12-byte IV and GCM authentication tag.
   *
   * @param plaintext - Sensitive string to protect before DB persistence.
   * @returns Key-versioned encrypted token string.
   */
  encrypt(plaintext: string): string {
    const iv = randomBytes(IV_BYTE_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${this.keyVersion}:${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
  }

  /**
   * Decrypts and authenticates a key-versioned AES-256-GCM payload.
   *
   * @param payload - Ciphertext formatted by encrypt().
   * @returns Original UTF-8 plaintext.
   * @throws InternalServerErrorException on malformed format or authentication tag mismatch.
   */
  decrypt(payload: string): string {
    const parts = payload.split(':');
    if (parts.length !== 4) {
      this.throwEncryptionError('Invalid encrypted field format.');
    }
    const [, ivB64, tagB64, dataB64] = parts;
    if (!ivB64 || !tagB64 || !dataB64) {
      this.throwEncryptionError('Incomplete encrypted field payload.');
    }

    try {
      const decipher = createDecipheriv(ALGORITHM, this.key, Buffer.from(ivB64, 'base64'));
      decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(dataB64, 'base64')),
        decipher.final(),
      ]);
      return decrypted.toString('utf8');
    } catch {
      this.throwEncryptionError('Failed to decrypt protected field.');
    }
  }

  private throwEncryptionError(message: string): never {
    throw new InternalServerErrorException({
      message,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: CORE_ERROR_CODES.INFRA_ENCRYPTION_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}
