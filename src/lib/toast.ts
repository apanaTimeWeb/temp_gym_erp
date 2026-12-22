// RESPONSIBILITY: Canonical application toast wrapper backed by sonner (Rule 82) with deterministic toast ID support.
import { toast as sonnerToast, type ExternalToast } from 'sonner';

export type AppToastOptions = ExternalToast & {
  /** Deterministic identifier to prevent duplicate toast flooding for the same intent. */
  id?: string | number;
};

/**
 * Approved global toast utility backed by `sonner`.
 * Prefer supplying a deterministic `id` for mutations and error alerts.
 */
export const toast = {
  success: (message: string, options?: AppToastOptions) => sonnerToast.success(message, options),
  error: (message: string, options?: AppToastOptions) => sonnerToast.error(message, options),
  warning: (message: string, options?: AppToastOptions) => sonnerToast.warning(message, options),
  info: (message: string, options?: AppToastOptions) => sonnerToast.info(message, options),
  loading: (message: string, options?: AppToastOptions) => sonnerToast.loading(message, options),
  message: (message: string, options?: AppToastOptions) => sonnerToast.message(message, options),
  dismiss: (id?: string | number) => sonnerToast.dismiss(id),
} as const;

export default toast;
