import { describe, expect, it } from 'vitest';
import { resolveAppLocale } from './locale';
import { getAppMessages } from './active_messages';

describe('deployment locale contract', () => {
  it('defaults to English and accepts only supported locales', () => {
    expect(resolveAppLocale(undefined)).toBe('en');
    expect(resolveAppLocale('hi')).toBe('hi');
    expect(() => resolveAppLocale('fr')).toThrow();
  });
  it('selects genuine messages without falling back to English', () => {
    expect(getAppMessages('en')).toHaveProperty('AUTH_LOGIN.FORM_SUBMIT', 'Sign in');
    expect(getAppMessages('hi')).toHaveProperty('AUTH_LOGIN.FORM_SUBMIT', 'साइन इन करें');
  });
});
