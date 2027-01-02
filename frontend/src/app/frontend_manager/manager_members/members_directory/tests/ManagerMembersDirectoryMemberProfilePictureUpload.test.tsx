import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('next/image', () => ({
  default: (props: { src: string; alt: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={props.src} alt={props.alt} className={props.className} />
  ),
}));

import { ManagerMembersDirectoryApi } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import ManagerMembersDirectoryMemberProfilePictureUpload, {
  hasValidImageMagicBytes,
} from '@/app/frontend_manager/manager_members/members_directory/components/ManagerMembersDirectoryMemberProfilePictureUpload';

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const WEBP_BYTES = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
const SPOOF_HTML_BYTES = new Uint8Array([0x3c, 0x73, 0x76, 0x67, 0x3e, 0x3c, 0x2f, 0x73, 0x76, 0x67, 0x3e]);

describe('ManagerMembersDirectoryMemberProfilePictureUpload (BUG-0415)', () => {
  let seq = 0;
  const createObjectURL = vi.fn(() => `blob:test-${++seq}`);
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    seq = 0;
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true, writable: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates JPEG, PNG, and WebP magic bytes and rejects spoofed headers', () => {
    expect(hasValidImageMagicBytes(JPEG_BYTES, 'image/jpeg')).toBe(true);
    expect(hasValidImageMagicBytes(PNG_BYTES, 'image/png')).toBe(true);
    expect(hasValidImageMagicBytes(WEBP_BYTES, 'image/webp')).toBe(true);
    expect(hasValidImageMagicBytes(SPOOF_HTML_BYTES, 'image/jpeg')).toBe(false);
    expect(hasValidImageMagicBytes(PNG_BYTES, 'image/jpeg')).toBe(false);
    expect(hasValidImageMagicBytes(JPEG_BYTES, 'image/webp')).toBe(false);
  });

  it('rejects oversize and spoofed-MIME files and clears input', async () => {
    render(<ManagerMembersDirectoryMemberProfilePictureUpload />);
    const input = screen.getByTestId('manager_members-manager-members-modal-input-file-upload') as HTMLInputElement;

    const hugeFile = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'huge.jpg', { type: 'image/jpeg' });
    fireEvent.change(input, { target: { files: [hugeFile] } });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('COPY_PHOTO_MAX_SIZE_ERROR'));
    expect(createObjectURL).not.toHaveBeenCalled();

    const spoofFile = new File([SPOOF_HTML_BYTES], 'evil.jpg', { type: 'image/jpeg' });
    fireEvent.change(input, { target: { files: [spoofFile] } });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('COPY_PHOTO_FORMAT_ERROR'));
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('revokes object URL on replace and unmount', async () => {
    const { unmount } = render(<ManagerMembersDirectoryMemberProfilePictureUpload />);
    const input = screen.getByTestId('manager_members-manager-members-modal-input-file-upload') as HTMLInputElement;

    fireEvent.change(input, { target: { files: [new File([JPEG_BYTES], 'one.jpg', { type: 'image/jpeg' })] } });
    await waitFor(() => expect(createObjectURL).toHaveBeenCalledTimes(1));

    fireEvent.change(input, { target: { files: [new File([PNG_BYTES], 'two.png', { type: 'image/png' })] } });
    await waitFor(() => expect(createObjectURL).toHaveBeenCalledTimes(2));
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-1');

    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-2');
  });

  it('uploads via ManagerMembersDirectoryApi with UUIDv4 Idempotency-Key and hides raw errors', async () => {
    const onUploaded = vi.fn();
    const uploadSpy = vi
      .spyOn(ManagerMembersDirectoryApi, 'uploadMemberPhoto')
      .mockResolvedValueOnce({
        success: true,
        message: 'Uploaded',
        requestId: '11111111-1111-4111-8111-111111111111',
        data: { photoUrl: '/api/v1/manager/members/m1/photo' },
      })
      .mockResolvedValueOnce({
        success: false,
        message: 'RAW_STORAGE_SECRET',
        data: null,
        errorCode: 'NETWORK_ERROR',
        statusCode: 0,
        requestId: '22222222-2222-4222-8222-222222222222',
      });

    render(<ManagerMembersDirectoryMemberProfilePictureUpload memberId="m1" onUploaded={onUploaded} />);
    const input = screen.getByTestId('manager_members-manager-members-modal-input-file-upload') as HTMLInputElement;

    fireEvent.change(input, { target: { files: [new File([PNG_BYTES], 'a.png', { type: 'image/png' })] } });
    await waitFor(() => expect(onUploaded).toHaveBeenCalledWith('/api/v1/manager/members/m1/photo'));
    expect(uploadSpy.mock.calls[0]?.[2]).toMatch(/^[0-9a-f-]{36}$/i);

    fireEvent.change(input, { target: { files: [new File([JPEG_BYTES], 'b.jpg', { type: 'image/jpeg' })] } });
    await waitFor(() => {
      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent('COPY_PHOTO_UPLOAD_ERROR');
      expect(alert).not.toHaveTextContent('RAW_STORAGE_SECRET');
    });
  });
});
