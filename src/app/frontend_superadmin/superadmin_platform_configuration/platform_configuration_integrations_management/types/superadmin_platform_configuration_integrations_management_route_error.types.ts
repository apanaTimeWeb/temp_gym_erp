/** Route error boundary contract owned by Superadmin Integrations. */
export interface SuperadminPlatformConfigurationIntegrationsRouteErrorProps {
  error?: Error & { digest?: string };
  reset: () => void;
}
