import { env } from '@/config/env';
import { resolveApiEndpoint } from '@/lib/api_endpoint_policy';

/**
 * Raw server HTTP adapter for the verified source-declared Auth transport callers.
 * Keep real Response/status and manual redirect handling; never send caller headers
 * to an origin other than the configured upstream API.
 */
export async function apiFetchRaw(url: string, options: RequestInit = {}): Promise<Response> {
  const destination = resolveApiEndpoint(url, undefined, env.NEXT_PUBLIC_API_URL);
  if (!destination || !/^https?:\/\//i.test(url)) throw new Error('Invalid upstream API destination.');
  return fetch(destination.href, {
    ...options,
    cache: 'no-store',
    redirect: 'manual',
  });
}

export default apiFetchRaw;
