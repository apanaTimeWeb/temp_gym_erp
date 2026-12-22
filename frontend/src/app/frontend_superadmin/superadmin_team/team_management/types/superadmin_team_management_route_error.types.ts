// RESPONSIBILITY: Type contract for the Next.js route error boundary.

export interface SuperadminRouteErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}
