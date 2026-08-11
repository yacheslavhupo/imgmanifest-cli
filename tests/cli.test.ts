import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { main, parseCli } from '../src/cli.ts';

test('rejects missing directory', () => {
  assert.equal(parseCli([]), 2);
});

test('rejects unknown format', () => {
  assert.equal(parseCli(['public', '--format', 'yaml']), 2);
});

test('writes a json manifest', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'imgmanifest-cli-'));
  await writeFile(path.join(root, 'hero.png'), 'abc');
  const out = path.join(root, 'manifest.json');
  const code = await main([root, '--out', out, '--quiet']);
  assert.equal(code, 0);
  const manifest = JSON.parse(await readFile(out, 'utf8'));
  assert.equal(manifest.assets.length, 1);
  assert.equal(manifest.assets[0].path, 'hero.png');
});

test('writes jsonl when requested', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'imgmanifest-cli-'));
  await writeFile(path.join(root, 'icon.svg'), '<svg/>');
  const out = path.join(root, 'manifest.jsonl');
  const code = await main([root, '--out', out, '--format', 'jsonl', '--quiet']);
  assert.equal(code, 0);
  const lines = (await readFile(out, 'utf8')).trim().split('\n');
  assert.equal(JSON.parse(lines[0]).type, 'manifest');
  assert.equal(JSON.parse(lines[1]).path, 'icon.svg');
});
