// RESPONSIBILITY: MSW v2 handlers for the verified Booking POST endpoint and isolated mutable fixtures.
// These are simulated responses, NOT claims about fields emitted by the production backend.
import { delay, http, HttpResponse } from 'msw';
import { PUBLIC_LANDING_MOCK_HTTP_STATUS } from '@/app/frontend_public/public_landing/landing_booking/constants/PublicLandingBookingMockHttpStatusConstants';
import { PublicLandingBookingApiPayloadSchema } from '@/app/frontend_public/public_landing/landing_booking/schemas/PublicLandingBookingSchema';
import { hasPublicLandingMutationKey, isPublicLandingMutationConflict, landingMockState, nextPublicLandingMockId, rememberPublicLandingMutationKey } from '@/app/frontend_public/public_landing/landing_booking/mocks/fixtures/PublicLandingBookingMockFixtures';
import { getPublicLandingBookingMockScenario, PUBLIC_LANDING_BOOKING_MOCK_SCENARIOS } from '@/app/frontend_public/public_landing/landing_booking/mocks/scenarios/public_landing_booking.scenarios';
import { PUBLIC_LANDING_BOOKING_API } from '@/app/frontend_public/public_landing/landing_booking/config/public_landing_booking.url_config';

const uuidV4Pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Canonical UUID trace generated inside the test fixture; not an upstream server request. */
function mockRequestId(): string { return crypto.randomUUID(); }

function mockFailure(statusCode: number, errorCode: string, message: string): Response {
  return HttpResponse.json({
    success: false, message, data: null, error: errorCode, errorCode, statusCode, requestId: mockRequestId(),
  }, { status: statusCode });
}

/** Existing optional wire fields remain unchanged in production schema; mocks emit a stricter local envelope. */
export const landingHandlers = [
  http.post(`*${PUBLIC_LANDING_BOOKING_API.BOOKING}`, async ({ request }) => {
    const key = request.headers.get('Idempotency-Key');
    if (!key) return mockFailure(PUBLIC_LANDING_MOCK_HTTP_STATUS.BAD_REQUEST,
      'IDEMPOTENCY.KEY.REQUIRED', 'A request idempotency key is required.');
    if (!uuidV4Pattern.test(key)) return mockFailure(PUBLIC_LANDING_MOCK_HTTP_STATUS.BAD_REQUEST,
      'IDEMPOTENCY.KEY.INVALID', 'Idempotency-Key must be a UUIDv4.');

    let body: unknown;
    try { body = await request.json(); }
    catch { return mockFailure(PUBLIC_LANDING_MOCK_HTTP_STATUS.BAD_REQUEST,
      'VALIDATION.DTO.FAILED', 'Please check the submitted form fields.'); }
    const parsed = PublicLandingBookingApiPayloadSchema.safeParse(body);
    if (!parsed.success) return mockFailure(PUBLIC_LANDING_MOCK_HTTP_STATUS.BAD_REQUEST,
      'VALIDATION.DTO.FAILED', 'Please check the submitted form fields.');

    const scenario = getPublicLandingBookingMockScenario();
    if (scenario === PUBLIC_LANDING_BOOKING_MOCK_SCENARIOS.UNAUTHORIZED) {
      return mockFailure(PUBLIC_LANDING_MOCK_HTTP_STATUS.UNAUTHORIZED,
        'UNAUTHORIZED', 'This mock scenario denies access.');
    }
    if (scenario === PUBLIC_LANDING_BOOKING_MOCK_SCENARIOS.SERVER_500) {
      return mockFailure(PUBLIC_LANDING_MOCK_HTTP_STATUS.INTERNAL_SERVER_ERROR,
        'INTERNAL_SERVER_ERROR', 'This mock scenario simulates a server failure.');
    }
    if (scenario === PUBLIC_LANDING_BOOKING_MOCK_SCENARIOS.TIMEOUT) {
      await delay(15_000);
      return mockFailure(PUBLIC_LANDING_MOCK_HTTP_STATUS.SERVICE_UNAVAILABLE,
        'BOOKING_TIMEOUT', 'The simulated timeout was interrupted.');
    }

    // Mock-only safeguard: an idempotency key may replay exactly the same intent,
    // but must not silently accept a DIFFERENT normalized payload.
    const payloadFingerprint = JSON.stringify(parsed.data);
    if (isPublicLandingMutationConflict(key, payloadFingerprint)) {
      return mockFailure(PUBLIC_LANDING_MOCK_HTTP_STATUS.CONFLICT,
        'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH', 'This mock idempotency key was used for a different request.');
    }

    // ACTIVE and EMPTY accept the same contract. EMPTY begins with zero fixtures;
    // a successful mutation must still be visible in its owning mutable collection.
    const replayed = hasPublicLandingMutationKey(key);
    if (!replayed) {
      landingMockState.bookings.push({ ...parsed.data, id: nextPublicLandingMockId('booking') });
      rememberPublicLandingMutationKey(key, payloadFingerprint);
    }
    return HttpResponse.json(
      {
        success: true, message: 'Booking submitted successfully. Our team will contact you shortly.', data: null, requestId: mockRequestId(),
      },
      {
        status: PUBLIC_LANDING_MOCK_HTTP_STATUS.CREATED,
        ...(replayed ? { headers: { 'X-Cache': 'IDEMPOTENCY_HIT' } } : {}),
      },
    );
  }),
];

// Preserve the historical opt-in error-scenario export for existing consumers.
// New scenarios operate on the verified POST route above, without suffix endpoints.
export const landingErrorScenarioHandlers = [
  http.post('*/landing/bookings-error', () => mockFailure(
    PUBLIC_LANDING_MOCK_HTTP_STATUS.SERVICE_UNAVAILABLE,
    'BOOKING_SERVICE_UNAVAILABLE', 'Booking service is temporarily unavailable. Please try again.',
  )),
];
