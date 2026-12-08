import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildManifest, toJsonl } from '../src/manifest.ts';

test('jsonl keeps assets sorted after serialization', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'imgmanifest-jsonl-sort-'));
  await writeFile(path.join(root, 'z.png'), 'z');
  await writeFile(path.join(root, 'a.png'), 'a');
  const manifest = await buildManifest(root, { now: new Date('2024-01-02T03:04:05.000Z') });
  const lines = toJsonl(manifest).trim().split('\n').slice(1);
  assert.deepEqual(lines.map((line) => JSON.parse(line).path), ['a.png', 'z.png']);
});
