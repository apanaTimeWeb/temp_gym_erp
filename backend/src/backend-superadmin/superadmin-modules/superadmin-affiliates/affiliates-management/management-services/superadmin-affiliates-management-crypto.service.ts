// RESPONSIBILITY: Encrypts/masks affiliate payout metadata via AES-256-GCM and provides deterministic SHA-256/date helpers (Rules 35, 53, 103).
// FLOW: Orchestrator -> CryptoService -> AesEncryptionService / maskAffiliatePayoutDetails (zero raw bank plaintext leaks).

import { createHash } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';

import { MASKED_PAYOUT_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';
import { SuperadminAffiliateInvalidContentException } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-exceptions/superadmin-affiliates-management.exceptions';
import { maskAffiliatePayoutDetails } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-mappers/superadmin-affiliates-management.mapper';

const MAX_BANK_JSON_BYTES = 2000;

/** Resolved encryption output distinguishing preserve (undefined), clear (null), and update (ciphertext). */
export interface ResolvedAffiliatePayout {
  readonly ciphertext: string | null | undefined;
  readonly digest: string | null;
}

/** Local helper service isolating AES payout encryption, safe masking, and SHA-256 fingerprinting. */
@Injectable()
export class SuperadminAffiliatesManagementCryptoService {
  constructor(private readonly aesEncryption: AesEncryptionService) {}

  /** Computes lowercase SHA-256 hex digest so raw payout destinations never enter idempotency keys. */
  sha256(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('hex');
  }

  /** Validates real UTC calendar date strings (rejects impossible dates such as 2026-02-31). */
  isRealIsoDate(dateOnly: string): boolean {
    const parsed = new Date(`${dateOnly}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === dateOnly;
  }

  /**
   * Resolves payoutDetails/bankDetails into key-versioned ciphertext + digest.
   * On update, blank strings and `****`-prefixed sentinels preserve existing ciphertext safely.
   */
  resolveEncryptedPayout(
    payoutDetails: string | undefined,
    bankDetails: Record<string, unknown> | null | undefined,
    isCreate: boolean,
  ): ResolvedAffiliatePayout {
    if (payoutDetails !== undefined) {
      const cleaned = sanitizePlainText(payoutDetails);
      if (cleaned.startsWith(MASKED_PAYOUT_PREFIX)) {
        if (isCreate) {
          throw new SuperadminAffiliateInvalidContentException();
        }
        return { ciphertext: undefined, digest: null };
      }
      if (cleaned.length > 0) {
        return { ciphertext: this.aesEncryption.encrypt(cleaned), digest: this.sha256(cleaned) };
      }
    }

    if (bankDetails !== undefined) {
      if (bankDetails === null) {
        return { ciphertext: null, digest: 'NULL' };
      }
      const serialized = JSON.stringify(bankDetails);
      if (serialized.length > MAX_BANK_JSON_BYTES) {
        throw new SuperadminAffiliateInvalidContentException();
      }
      if (Object.keys(bankDetails).length > 0) {
        return {
          ciphertext: this.aesEncryption.encrypt(serialized),
          digest: this.sha256(serialized),
        };
      }
    }

    return { ciphertext: isCreate ? null : undefined, digest: null };
  }

  /** Decrypts stored ciphertext and masks all characters except the last 4 of the account/UPI identifier. */
  decryptAndMask(encrypted: string | null): string | null {
    if (!encrypted) {
      return null;
    }
    const decrypted = this.aesEncryption.decrypt(encrypted).trim();
    if (!decrypted.startsWith('{')) {
      return maskAffiliatePayoutDetails(decrypted);
    }
    try {
      const parsed = JSON.parse(decrypted) as Record<string, unknown>;
      const candidate =
        parsed.accountNumber ??
        parsed.upiId ??
        parsed.iban ??
        parsed.account ??
        Object.values(parsed)[0];
      const target =
        typeof candidate === 'string' || typeof candidate === 'number'
          ? String(candidate)
          : decrypted;
      return maskAffiliatePayoutDetails(target);
    } catch {
      return maskAffiliatePayoutDetails(decrypted);
    }
  }
}
