import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditLocaleSources, registeredLocalePaths } from './check_locale_merge.mjs';

test('checks actual registry order rather than import order', () => {
  const source = "import a from '@/a.json';\nimport b from '@/b.json';\nconst allSources: LocaleMessages[] = [b, a];";
  assert.deepEqual(registeredLocalePaths(source), ['@/b.json', '@/a.json']);
});

test('rejects unknown and duplicate registered sources', () => {
  const prefix = "import a from '@/a.json';\nconst allSources = ";
  assert.throws(() => registeredLocalePaths(prefix + '[a, missing];'));
  assert.throws(() => registeredLocalePaths(prefix + '[a, a];'));
});

test('reports differing values and both directions of structural collision', () => {
  const sources = [
    { file: 'a', messages: { title: 'a', branch: { label: 'old' }, leaf: 'old' } },
    { file: 'b', messages: { title: 'b', branch: 'new', leaf: { label: 'new' } } },
  ];
  assert.deepEqual(auditLocaleSources(sources).map(x => x.key), ['title', 'branch', 'leaf']);
});

test('does not report identical values or nonoverlapping branches', () => {
  assert.deepEqual(auditLocaleSources([
    { file: 'a', messages: { feature: { name: 'Gym', first: 'First' } } },
    { file: 'b', messages: { feature: { name: 'Gym', second: 'Second' } } },
  ]), []);
});

test('reports a later return to the first value after a conflicting override', () => {
  assert.deepEqual(auditLocaleSources([
    { file: 'a', messages: { title: 'a' } },
    { file: 'b', messages: { title: 'b' } },
    { file: 'c', messages: { title: 'a' } },
  ]).map(x => [x.first, x.next]), [['a', 'b'], ['b', 'c']]);
});
