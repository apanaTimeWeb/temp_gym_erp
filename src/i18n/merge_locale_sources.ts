// Shared host locale assembly. Feature dictionaries retain their own ownership.
export type LocaleMessages = { [key: string]: string | LocaleMessages };

const unsafeKeys = new Set(['__proto__', 'constructor', 'prototype']);

function mergeInto(target: LocaleMessages, source: LocaleMessages): void {
  for (const [key, value] of Object.entries(source)) {
    if (unsafeKeys.has(key)) throw new Error('Unsafe locale key: ' + key);
    if (typeof value === 'string') {
      target[key] = value;
    } else {
      const previous = Object.hasOwn(target, key) ? target[key] : undefined;
      const branch = typeof previous === 'object' && previous !== null ? previous : {};
      mergeInto(branch, value);
      target[key] = branch;
    }
  }
}

/** Preserve existing registry precedence without sharing mutable source objects. */
export function mergeLocaleSources(sources: readonly LocaleMessages[]): LocaleMessages {
  const result: LocaleMessages = {};
  for (const source of sources) mergeInto(result, source);
  return result;
}
