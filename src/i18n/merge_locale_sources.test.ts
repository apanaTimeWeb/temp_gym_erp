import { describe, expect, it } from 'vitest';
import { mergeLocaleSources } from '@/i18n/merge_locale_sources';
import type { LocaleMessages } from '@/i18n/merge_locale_sources';

describe('shared locale assembly', () => {
  it('preserves sibling messages and existing registry precedence without mutating sources', () => {
    const first = { feature: { title: 'First', empty: 'Empty' } };
    const second = { feature: { title: 'Second', retry: 'Retry' } };
    const merged = mergeLocaleSources([first, second]);
    expect(merged).toEqual({ feature: { title: 'Second', empty: 'Empty', retry: 'Retry' } });
    expect(first).toEqual({ feature: { title: 'First', empty: 'Empty' } });
    expect(second).toEqual({ feature: { title: 'Second', retry: 'Retry' } });
    expect(merged.feature).not.toBe(first.feature);
    expect(merged.feature).not.toBe(second.feature);
  });

  it('handles both leaf-to-branch and branch-to-leaf replacement in registry order', () => {
    expect(mergeLocaleSources([{ key: 'old' }, { key: { title: 'New' } }])).toEqual({ key: { title: 'New' } });
    expect(mergeLocaleSources([{ key: { title: 'Old' } }, { key: 'new' }])).toEqual({ key: 'new' });
  });

  it.each(['__proto__', 'constructor', 'prototype'])('rejects dangerous dictionary key %s', key => {
    const malicious = JSON.parse(JSON.stringify({ feature: { [key]: { polluted: 'yes' } } })) as LocaleMessages;
    expect(() => mergeLocaleSources([malicious])).toThrow('Unsafe locale key');
    expect(Object.hasOwn(Object.prototype, 'polluted')).toBe(false);
  });

  it('retains ICU placeholders and intentionally empty strings verbatim', () => {
    expect(mergeLocaleSources([{ count: '{n, plural, one {# gym} other {# gyms}}', empty: '' }]))
      .toEqual({ count: '{n, plural, one {# gym} other {# gyms}}', empty: '' });
  });
});
