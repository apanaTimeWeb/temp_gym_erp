// RESPONSIBILITY: Renders ManagerMembersDirectoryMemberProfilePictureUpload's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useState, useRef, useEffect, type ChangeEvent } from 'react';
import Image from 'next/image';
import { Camera, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ManagerMembersDirectoryApi } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';

const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function createPhotoIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 15) | 64;
  bytes[8] = (bytes[8]! & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Verifies real image magic-byte signatures so spoofed MIME headers cannot bypass validation. */
export function hasValidImageMagicBytes(bytes: Uint8Array, declaredMime: string): boolean {
  if (declaredMime === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (declaredMime === 'image/png') {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
    );
  }
  if (declaredMime === 'image/webp') {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    );
  }
  return false;
}

export interface ManagerMembersDirectoryMemberProfilePictureUploadProps {
  memberId?: string | null;
  initialPhotoUrl?: string | null;
  onUploaded?: (photoUrl: string) => void;
}

/**
 * ManagerMembersDirectoryMemberProfilePictureUpload
 * Displays a circular file-upload zone for capturing and persisting a member's face photo (S3 or local fallback when memberId is present; preview otherwise).
 */
export default function ManagerMembersDirectoryMemberProfilePictureUpload(
  props: ManagerMembersDirectoryMemberProfilePictureUploadProps = {},
) {
  const { memberId, initialPhotoUrl, onUploaded } = props;
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialPhotoUrl ?? null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const selectionSeqRef = useRef(0);

  const replacePreviewUrl = (nextUrl: string | null) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
  };

  useEffect(() => {
    return () => {
      selectionSeqRef.current += 1;
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const clearInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const seq = selectionSeqRef.current + 1;
    selectionSeqRef.current = seq;
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_PHOTO_SIZE_BYTES) {
      setFileError(t('COPY_PHOTO_MAX_SIZE_ERROR'));
      clearInput();
      return;
    }
    if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
      setFileError(t('COPY_PHOTO_FORMAT_ERROR'));
      clearInput();
      return;
    }

    let headerBytes: Uint8Array;
    try {
      const buf = await file.slice(0, 12).arrayBuffer();
      headerBytes = new Uint8Array(buf);
    } catch {
      if (selectionSeqRef.current === seq) {
        setFileError(t('COPY_PHOTO_FORMAT_ERROR'));
        clearInput();
      }
      return;
    }

    if (selectionSeqRef.current !== seq) return;
    if (!hasValidImageMagicBytes(headerBytes, file.type)) {
      setFileError(t('COPY_PHOTO_FORMAT_ERROR'));
      clearInput();
      return;
    }

    replacePreviewUrl(URL.createObjectURL(file));

    if (memberId) {
      setUploading(true);
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = '';
        for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]!);
        const dataBase64 = btoa(binary);
        const res = await ManagerMembersDirectoryApi.uploadMemberPhoto(
          memberId,
          { dataBase64, mimeType: file.type },
          createPhotoIdempotencyKey(),
        );
        if (!res.success || !res.data.photoUrl) {
          if (selectionSeqRef.current === seq) {
            setFileError(t('COPY_PHOTO_UPLOAD_ERROR'));
          }
          return;
        }
        if (selectionSeqRef.current === seq) {
          onUploaded?.(res.data.photoUrl);
        }
      } catch {
        if (selectionSeqRef.current === seq) {
          setFileError(t('COPY_PHOTO_UPLOAD_ERROR'));
        }
      } finally {
        if (selectionSeqRef.current === seq) setUploading(false);
      }
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    selectionSeqRef.current += 1;
    replacePreviewUrl(null);
    setFileError(null);
    clearInput();
  };

  return (
    <div className="flex flex-col items-center justify-center mb-6 pb-6 border-b border-border">
      <div className="w-24 h-24 rounded-full bg-input border-2 border-dashed border-border flex flex-col items-center justify-center text-text-secondary mb-3 relative overflow-hidden group motion-safe:transition-colors motion-safe:duration-base ease-in-out hover:border-primary">
        {previewUrl ? (
          <>
            <Image src={previewUrl} alt={t('COPY_MEMBER_PREVIEW_ALT')} width={96} height={96} unoptimized className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={handleRemove}
              aria-label={t('COPY_REMOVE_PHOTO')}
              className="absolute inset-0 bg-overlay-backdrop text-on-danger flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity motion-safe:duration-base cursor-pointer"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <Camera size={18} strokeWidth={2} className="mb-1 motion-safe:transition-colors motion-safe:duration-base ease-in-out" aria-hidden="true"/>
            <span className="text-xs font-medium motion-safe:transition-colors motion-safe:duration-base ease-in-out">{t("COPY_UPLOAD")}</span>
          </>
        )}
        <input
          ref={fileInputRef}
          data-testid="manager_members-manager-members-modal-input-file-upload"
          type="file"
          aria-label={t("COPY_UPLOAD_MEMBER_PROFILE_PICTURE_FACE_VERIFICATION")}
          className="absolute inset-0 opacity-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          accept="image/jpeg,image/png,image/webp"
          disabled={uploading}
          onChange={(ev) => { void handleFileChange(ev); }}
        />
      </div>
      {uploading && <p role="status" className="text-xs text-secondary mb-1">{t('COPY_PHOTO_UPLOADING')}</p>}
      {fileError && <p role="alert" className="text-xs text-danger-text mb-1">{fileError}</p>}
      <p className="text-xs text-text-secondary text-center max-w-xs">{t("COPY_UPLOAD_CLEAR_FACE_PHOTO_USED_QR_CODE_FACE_VERIFICATION")}</p>
    </div>
  );
}
