import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export type AssetRecord = {
  path: string;
  bytes: number;
  sha256: string;
  cacheKey: string;
};

export type Manifest = {
  version: 1;
  root: string;
  generatedAt: string;
  algorithm: 'sha256';
  assets: AssetRecord[];
};

export type BuildOptions = {
  extensions?: Set<string>;
  now?: Date;
};

export const DEFAULT_EXTENSIONS = new Set([
  '.avif', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp'
]);

export function normalizeExtension(value: string): string {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return '';
  return trimmed.startsWith('.') ? trimmed : `.${trimmed}`;
}

export function isImageFile(filePath: string, extensions = DEFAULT_EXTENSIONS): boolean {
  return extensions.has(path.extname(filePath).toLowerCase());
}

async function walk(dir: string, extensions: Set<string>): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walk(full, extensions));
    } else if (entry.isFile() && isImageFile(full, extensions)) {
      files.push(full);
    }
  }
  return files;
}

async function digestFile(filePath: string): Promise<{ sha256: string; bytes: number }> {
  const data = await readFile(filePath);
  const sha256 = createHash('sha256').update(data).digest('hex');
  return { sha256, bytes: data.byteLength };
}

export async function buildManifest(root: string, options: BuildOptions = {}): Promise<Manifest> {
  const extensions = options.extensions ?? DEFAULT_EXTENSIONS;
  const absoluteRoot = path.resolve(root);
  const files = await walk(absoluteRoot, extensions);
  const assets: AssetRecord[] = [];
  for (const file of files) {
    const relative = path.relative(absoluteRoot, file).split(path.sep).join('/');
    const digest = await digestFile(file);
    assets.push({
      path: relative,
      bytes: digest.bytes,
      sha256: digest.sha256,
      cacheKey: digest.sha256.slice(0, 16)
    });
  }
  assets.sort((left, right) => left.path.localeCompare(right.path));
  return {
    version: 1,
    root: path.basename(absoluteRoot),
    generatedAt: (options.now ?? new Date()).toISOString(),
    algorithm: 'sha256',
    assets
  };
}

export function toJson(manifest: Manifest): string {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

export function toJsonl(manifest: Manifest): string {
  const header = {
    type: 'manifest',
    version: manifest.version,
    root: manifest.root,
    generatedAt: manifest.generatedAt,
    algorithm: manifest.algorithm
  };
  const lines = [JSON.stringify(header)];
  for (const asset of manifest.assets) {
    lines.push(JSON.stringify({ type: 'asset', ...asset }));
  }
  return `${lines.join('\n')}\n`;
}
