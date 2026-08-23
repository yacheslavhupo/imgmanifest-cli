# imgmanifest-cli

Hash image assets and emit a cache-busting manifest. Walks a directory, hashes every image with SHA-256, and writes JSON or JSONL.

## Quick start

```sh
node --experimental-strip-types src/cli.ts public/img --out manifest.json
```

The command prints one summary line unless `--quiet` is set:

```text
wrote 42 assets to manifest.json
```

## Flags

| flag | default | notes |
| --- | --- | --- |
| `<dir>` | required | image directory to scan |
| `--out <file>` | `manifest.json` | output path |
| `--format <kind>` | `json` | `json` or `jsonl` |
| `--ext <list>` | image types | comma-separated, dots optional |
| `--quiet` | off | suppress the summary line |
| `-h`, `--help` | off | print usage |

Default extensions: `.avif`, `.gif`, `.jpeg`, `.jpg`, `.png`, `.svg`, `.webp`.

## Output

JSON output is a single object with sorted `assets`:

```json
{
  "version": 1,
  "root": "img",
  "generatedAt": "2024-01-02T03:04:05.000Z",
  "algorithm": "sha256",
  "assets": [
    {
      "path": "hero.png",
      "bytes": 2048,
      "sha256": "9f2c...",
      "cacheKey": "9f2c..."
    }
  ]
}
```

`--format jsonl` emits a `manifest` header line, then one `asset` line per file.

## Exit codes

| code | meaning |
| --- | --- |
| 0 | manifest written |
| 1 | filesystem or hashing error |
| 2 | bad arguments |

## Tests

```sh
npm test
```
