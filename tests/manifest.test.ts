import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildManifest, isImageFile, normalizeExtension, toJsonl } from '../src/manifest.ts';

test('normalizes extensions', () => {
  assert.equal(normalizeExtension('PNG'), '.png');
  assert.equal(normalizeExtension('.JPG'), '.jpg');
  assert.equal(normalizeExtension('  '), '');
});

test('detects image extensions', () => {
  assert.equal(isImageFile('hero.PNG'), true);
  assert.equal(isImageFile('notes.txt'), false);
});

test('builds a sorted manifest with cache keys', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'imgmanifest-'));
  await mkdir(path.join(root, 'nested'));
  await writeFile(path.join(root, 'b.png'), 'second');
  await writeFile(path.join(root, 'a.jpg'), 'first');
  await writeFile(path.join(root, 'nested', 'c.webp'), 'third');
  await writeFile(path.join(root, 'ignore.txt'), 'no');
  const manifest = await buildManifest(root, { now: new Date('2024-01-02T03:04:05.000Z') });
  assert.equal(manifest.assets.length, 3);
  assert.deepEqual(manifest.assets.map((asset) => asset.path), ['a.jpg', 'b.png', 'nested/c.webp']);
  assert.equal(manifest.assets[0].bytes, 5);
  assert.match(manifest.assets[0].sha256, /^[a-f0-9]{64}$/);
  assert.equal(manifest.assets[0].cacheKey.length, 16);
  assert.equal(manifest.generatedAt, '2024-01-02T03:04:05.000Z');
});

test('serializes jsonl with a header and asset lines', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'imgmanifest-jsonl-'));
  await writeFile(path.join(root, 'one.png'), 'x');
  const manifest = await buildManifest(root, { now: new Date('2024-01-02T03:04:05.000Z') });
  const lines = toJsonl(manifest).trim().split('\n');
  assert.equal(lines.length, 2);
  assert.equal(JSON.parse(lines[0]).type, 'manifest');
  assert.equal(JSON.parse(lines[1]).path, 'one.png');
});
