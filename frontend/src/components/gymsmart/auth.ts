export type DemoRole = "superadmin" | "admin" | "manager" | "trainer";
export type LoginInput = { email: string; password: string; remember: boolean };
export type LoginFieldError = { field: string; message: string };

/** Preserves safe field-level validation errors across the sign-in presentation boundary. */
export class LoginSubmissionError extends Error {
  public readonly validationErrors?: LoginFieldError[];

  public constructor(message: string, validationErrors?: LoginFieldError[]) {
    super(message);
    this.name = "LoginSubmissionError";
    this.validationErrors = validationErrors;
  }
}

const endpoints = {
  login: process.env.NEXT_PUBLIC_GYMSMART_LOGIN_ENDPOINT,
  demo: process.env.NEXT_PUBLIC_GYMSMART_DEMO_ENDPOINT,
  reset: process.env.NEXT_PUBLIC_GYMSMART_RESET_ENDPOINT,
};

const fallbackRedirect = process.env.NEXT_PUBLIC_GYMSMART_DASHBOARD_PATH || "/dashboard";

function sameOriginPath(value: string): string {
  const url = new URL(value, window.location.origin);
  if (url.origin !== window.location.origin || !["http:", "https:"].includes(url.protocol)) {
    throw new Error("The destination is unavailable. Please contact your gym administrator.");
  }
  return url.pathname + url.search + url.hash;
}

/**
 * Adapter for your EXISTING backend. No user credentials are stored in the browser.
 * Expected success response: { success: true, redirectTo?: "/dashboard" }.
 * Your backend must set its secure HTTP-only session cookie and enforce authorization.
 */
async function request(kind: keyof typeof endpoints, payload: object): Promise<{ redirectTo?: string }> {
  const endpoint = endpoints[kind];
  if (!endpoint) {
    const action = kind === "reset" ? "Password reset" : kind === "demo" ? "The demo" : "Sign-in";
    throw new Error(`${action} is currently unavailable. Please contact your gym administrator.`);
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(sameOriginPath(endpoint), {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      // Never display raw backend errors, stack traces, or returned HTML.
      if (response.status === 429) throw new Error("Too many attempts. Please wait a moment and try again.");
      if (kind === "login" && response.status === 401) throw new Error("The email or password is incorrect. Please try again.");
      throw new Error("We couldn't complete your request. Please try again.");
    }
    if (!data || typeof data !== "object" || !("success" in data) || data.success !== true) {
      throw new Error("We couldn't complete your request. Please try again.");
    }
    const redirectTo = "redirectTo" in data && typeof data.redirectTo === "string" ? sameOriginPath(data.redirectTo) : undefined;
    return { redirectTo };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("The request timed out. Please try again.");
    }
    if (error instanceof TypeError) throw new Error("We couldn't connect. Check your connection and try again.");
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function signIn(input: LoginInput): Promise<void> {
  const result = await request("login", input);
  window.location.assign(sameOriginPath(result.redirectTo || fallbackRedirect));
}

export async function launchDemo(role: DemoRole): Promise<void> {
  const result = await request("demo", { role });
  window.location.assign(sameOriginPath(result.redirectTo || fallbackRedirect));
}

export async function resetPassword(email: string): Promise<void> {
  await request("reset", { email });
}
