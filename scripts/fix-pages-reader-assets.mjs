#!/usr/bin/env node
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function rebaseReaderAssetPaths(content, base = '/Demo') {
  const prefix = String(base || '').replace(/\/+$/u, '');
  let output = String(content);
  if (prefix && prefix !== '/') {
    output = output.replace(/(?<![A-Za-z0-9._-])\/materials\//gu, `${prefix}/materials/`);
  }
  output = output.replaceAll(
    "if (location.search.indexOf('v=' + IA_BUILD) < 0){",
    "if (!new URLSearchParams(location.search).has('v')){",
  );
  output = output.replaceAll(
    "location.replace(location.pathname + '?v=' + IA_BUILD + (location.hash || ''));",
    "const params = new URLSearchParams(location.search); params.set('v', IA_BUILD); location.replace(location.pathname + '?' + params.toString() + (location.hash || ''));",
  );
  return output;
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
  if (!base) return { files: 0, replacements: 0, cacheGuards: 0, preservedQueries: 0 };
  let files = 0;
  let replacements = 0;
  let cacheGuards = 0;
  let preservedQueries = 0;
  for (const file of await walkFiles(outputDir)) {
    if (!/\.(?:html|js|css|json)$/iu.test(file)) continue;
    const original = await readFile(file, 'utf8');
    const rebased = rebaseReaderAssetPaths(original, base);
    if (rebased === original) continue;
    replacements += original.match(/(?<![A-Za-z0-9._-])\/materials\//gu)?.length || 0;
    cacheGuards += (original.match(/if \(location\.search\.indexOf\('v=' \+ IA_BUILD\) < 0\)\{/gu) || []).length;
    preservedQueries += (original.match(/location\.replace\(location\.pathname \+ '\?v=' \+ IA_BUILD/gu) || []).length;
    files += 1;
    await writeFile(file, rebased);
  }
  return { files, replacements, cacheGuards, preservedQueries };
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  const result = await fixBuiltReaderAssets();
  console.log(`GitHub Pages reader assets rebased: ${result.replacements} URLs in ${result.files} files; ${result.cacheGuards} stale-cache redirects now respect the current asset URL and preserve lesson filters.`);
}
