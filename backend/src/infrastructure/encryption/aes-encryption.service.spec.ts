// RESPONSIBILITY: Unit tests verifying AES-256-GCM round-trip encryption, unique IVs, and tamper detection (Rules 53 & 101).
// FLOW: Plaintext PII -> AesEncryptionService.encrypt() -> decrypt() -> asserts confidentiality & integrity.

import { InternalServerErrorException } from '@nestjs/common';

import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';

import type { AppConfigService } from '@/core/config/app-config.service';

function makeConfig(keyBytes: Buffer): AppConfigService {
  return {
    get: (key: string) => {
      if (key === 'ENCRYPTION_KEY_BASE64') return keyBytes.toString('base64');
      if (key === 'ENCRYPTION_KEY_VERSION') return 'v1';
      return '';
    },
  } as unknown as AppConfigService;
}

describe('AesEncryptionService', () => {
  it('encrypts with random IVs and decrypts back identically', () => {
    const service = new AesEncryptionService(makeConfig(Buffer.alloc(32, 7)));
    const first = service.encrypt('1234-5678-9012');
    const second = service.encrypt('1234-5678-9012');

    expect(first).not.toBe(second);
    expect(first.startsWith('v1:')).toBe(true);
    expect(service.decrypt(first)).toBe('1234-5678-9012');
    expect(service.decrypt(second)).toBe('1234-5678-9012');
  });

  it('rejects tampered ciphertexts and wrong-length keys fail-fast', () => {
    const service = new AesEncryptionService(makeConfig(Buffer.alloc(32, 9)));
    const encrypted = service.encrypt('bank-account-999');
    const tampered = `${encrypted.slice(0, -2)}AA`;

    expect(() => service.decrypt(tampered)).toThrow(InternalServerErrorException);
    expect(() => new AesEncryptionService(makeConfig(Buffer.alloc(16, 1)))).toThrow(/32 bytes/);
  });
});
