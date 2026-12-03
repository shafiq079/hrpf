import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import ts from 'typescript';

const source = await readFile(new URL('../lib/format.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { formatDate, formatMonthYear } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

test('publication dates display API timestamps without exposing time or shifting the calendar day', () => {
  assert.equal(formatDate('2026-12-02T21:51:44.036Z'), '2 December 2026');
  assert.equal(formatDate('2026-12-02T23:30:00-05:00'), '2 December 2026');
  assert.equal(formatDate('2024-02-29'), '29 February 2024');
  assert.equal(formatMonthYear('2026-12-02T21:51:44.036Z'), 'Dec 2026');
  assert.equal(formatMonthYear('2026-06'), 'Jun 2026');
});

test('invalid dates remain readable and do not crash cards or detail pages', () => {
  for (const value of ['', 'Unknown', '2026-13-02', '2026-02-29', '2026-12-00']) {
    assert.equal(formatDate(value), value);
  }
  assert.equal(formatMonthYear('2026-13'), '2026-13');
  assert.equal(formatMonthYear('2026-unknown'), '2026-unknown');
});
