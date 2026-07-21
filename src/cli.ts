import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import path from 'node:path';
import { buildManifest, DEFAULT_EXTENSIONS, normalizeExtension, toJson, toJsonl } from './manifest.ts';

const HELP = `imgmanifest <dir> [options]

Hash image assets and write a manifest for cache busting.

Options:
  --out <file>       output path (default: manifest.json)
  --format <kind>    json or jsonl (default: json)
  --ext <list>       comma-separated extensions (default: image types)
  --quiet            suppress the summary line
  -h, --help         show this help

Exit codes: 0 ok, 1 runtime error, 2 usage error`;

type CliOptions = {
  root: string;
  out: string;
  format: 'json' | 'jsonl';
  extensions: Set<string>;
  quiet: boolean;
};

function usageError(message: string): number {
  process.stderr.write(`${message}\n`);
  return 2;
}

function parseExtensions(value: string | undefined): Set<string> {
  if (!value) return DEFAULT_EXTENSIONS;
  const extensions = new Set<string>();
  for (const part of value.split(',')) {
    const normalized = normalizeExtension(part);
    if (normalized) extensions.add(normalized);
  }
  return extensions.size > 0 ? extensions : DEFAULT_EXTENSIONS;
}

export function parseCli(argv: string[]): CliOptions | number {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        out: { type: 'string', default: 'manifest.json' },
        format: { type: 'string', default: 'json' },
        ext: { type: 'string' },
        quiet: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false }
      }
    });
  } catch (error) {
    return usageError(error instanceof Error ? error.message : 'invalid arguments');
  }
  if (parsed.values.help) {
    process.stdout.write(`${HELP}\n`);
    return 0;
  }
  if (parsed.positionals.length !== 1) {
    return usageError('expected exactly one image directory');
  }
  const format = parsed.values.format;
  if (format !== 'json' && format !== 'jsonl') {
    return usageError('--format must be json or jsonl');
  }
  return {
    root: parsed.positionals[0],
    out: parsed.values.out,
    format,
    extensions: parseExtensions(parsed.values.ext),
    quiet: parsed.values.quiet
  };
}

export async function main(argv: string[] = process.argv.slice(2)): Promise<number> {
  const parsed = parseCli(argv);
  if (typeof parsed === 'number') return parsed;
  try {
    const manifest = await buildManifest(parsed.root, { extensions: parsed.extensions });
    const output = parsed.format === 'jsonl' ? toJsonl(manifest) : toJson(manifest);
    await writeFile(parsed.out, output, 'utf8');
    if (!parsed.quiet) {
      const label = path.relative(process.cwd(), parsed.out) || parsed.out;
      process.stdout.write(`wrote ${manifest.assets.length} assets to ${label}\n`);
    }
    return 0;
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : 'manifest failed'}\n`);
    return 1;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const code = await main();
  process.exitCode = code;
}
