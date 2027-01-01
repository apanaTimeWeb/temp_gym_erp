import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { appLocale } from '@/i18n/locale';
import { subscribeSessionInvalidated } from '@/lib/session_events';

const requestId = '12345678-1234-4234-8234-123456789abc';
const mockFetch = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json' },
});
const envelope = (data: unknown) => ({ success: true, message: 'OK', requestId, data });
beforeEach(() => { mockFetch.mockReset(); vi.stubGlobal('fetch', mockFetch); });
afterEach(() => vi.unstubAllGlobals());

describe('canonical shared transport', () => {
  it('preserves validated server data, credentials and request identity', async () => {
    mockFetch.mockResolvedValue(json(envelope({ name: 'Actual response' })));
    const result = await apiFetch('/test', { dataSchema: z.object({ name: z.string() }) });
    expect(result).toMatchObject({ success: true, requestId, data: { name: 'Actual response' } });
    expect(mockFetch).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ credentials: 'include' }));
  });
  it.each([{}, { data: [] }, { success: true, message: 'OK', requestId }])('rejects noncanonical success %j', async payload => {
    mockFetch.mockResolvedValue(json(payload));
    expect(await apiFetch('/test')).toMatchObject({ success: false, errorCode: 'INVALID_API_ENVELOPE', data: null });
  });
  it('attaches the active deployment locale and preserves explicit language headers', async () => {
    mockFetch.mockResolvedValue(json(envelope(null)));
    await apiFetch('/test');
    expect(new Headers(mockFetch.mock.calls[0]?.[1]?.headers).get('Accept-Language')).toBe(appLocale);
    await apiFetch('/test', { headers: { 'Accept-Language': 'hi' } });
    expect(new Headers(mockFetch.mock.calls[1]?.[1]?.headers).get('Accept-Language')).toBe('hi');
  });
  it('rejects schema mismatches instead of returning unvalidated data', async () => {
    mockFetch.mockResolvedValue(json(envelope({ name: 123 })));
    expect(await apiFetch('/test', { dataSchema: z.object({ name: z.string() }) })).toMatchObject({ success: false, errorCode: 'INVALID_API_DATA_SCHEMA' });
  });
  it('rejects a failed response schema', async () => {
    mockFetch.mockResolvedValue(json(envelope('wrong')));
    expect(await apiFetch('/test', { responseSchema: z.object({ data: z.number() }) })).toMatchObject({ success: false, errorCode: 'INVALID_API_RESPONSE_SCHEMA' });
  });
  it('rejects successful HTML instead of treating it as business data', async () => {
    mockFetch.mockResolvedValue(new Response('<html>login</html>', { headers: { 'content-type': 'text/html' } }));
    expect(await apiFetch('/test')).toMatchObject({ success: false, errorCode: 'INVALID_API_CONTENT_TYPE' });
  });
  it('notifies cache subscribers on same-origin 401', async () => {
    const callback = vi.fn();
    const unsubscribe = subscribeSessionInvalidated(callback);
    try {
      mockFetch.mockResolvedValue(json({ success: false, data: null, message: 'Expired', errorCode: 'EXPIRED', statusCode: 401, requestId }, 401));
      expect(await apiFetch('/test')).toMatchObject({ success: false, statusCode: 401 });
      expect(callback).toHaveBeenCalledOnce();
    } finally { unsubscribe(); }
  });
  it.each(['https://unapproved.invalid/api', '//unapproved.invalid/api', 'https://user:secret@unapproved.invalid/api', 'data:text/plain,private', '/test#fragment'])(
    'rejects unsafe or unapproved destinations before fetching: %s', async endpoint => {
      const result = await apiFetch(endpoint, { headers: { Authorization: 'Bearer test-only' } });
      expect(result).toMatchObject({ success: false, errorCode: 'INVALID_API_ENDPOINT', data: null });
      expect(mockFetch).not.toHaveBeenCalled();
    },
  );
  it('does not expose raw network exception details', async () => {
    mockFetch.mockRejectedValue(new Error('private diagnostic'));
    expect(await apiFetch('/test')).toMatchObject({ success: false, errorCode: 'NETWORK_ERROR', message: 'Network request failed.' });
  });
});
