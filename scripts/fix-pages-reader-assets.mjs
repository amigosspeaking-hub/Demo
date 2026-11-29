#!/usr/bin/env node
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function rebaseReaderAssetPaths(content, base = '/Demo') {
  const prefix = String(base || '').replace(/\/+$/u, '');
  if (!prefix || prefix === '/') return String(content);
  return String(content).replace(/(?<![A-Za-z0-9._-])\/materials\//gu, `${prefix}/materials/`);
}

async function walkFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(entry => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walkFiles(target) : [target];
  }));
  return nested.flat();
}

export async function fixBuiltReaderAssets({ outputDir = path.resolve('dist/materials/readers'), base = process.env.GITHUB_ACTIONS === 'true' ? '/Demo' : '' } = {}) {
  if (!base) return { files: 0, replacements: 0 };
  let files = 0;
  let replacements = 0;
  for (const file of await walkFiles(outputDir)) {
    if (!/\.(?:html|js|css|json)$/iu.test(file)) continue;
    const original = await readFile(file, 'utf8');
    const rebased = rebaseReaderAssetPaths(original, base);
    if (rebased === original) continue;
    const before = original.match(/(?<![A-Za-z0-9._-])\/materials\//gu)?.length || 0;
    replacements += before;
    files += 1;
    await writeFile(file, rebased);
  }
  return { files, replacements };
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  const result = await fixBuiltReaderAssets();
  console.log(`GitHub Pages reader assets rebased: ${result.replacements} URLs across ${result.files} files.`);
}
