#!/usr/bin/env node
/**
 * Pulls everything the site shows from the backend's /api/site/ (portfolio-api,
 * https://portfolio.binarycastle.net) and writes a committed snapshot that the
 * Astro build reads.
 *
 * Why a committed snapshot rather than fetching at build time: the site still
 * rebuilds when the backend is down, and every content change is a readable
 * git diff.
 *
 * Usage:
 *   node scripts/sync-content.mjs              # sync and write
 *   node scripts/sync-content.mjs --dry-run    # fetch and report, write nothing
 *   node scripts/sync-content.mjs --check      # exit 1 if the snapshot is stale
 *
 * PORTFOLIO_API overrides the backend origin (e.g. http://localhost:8787).
 */
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { siteSchema } from '../src/lib/site-schema.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const siteFile = join(root, 'src/data/site.json');
const metaFile = join(root, 'src/data/sync-meta.json');

const argv = new Set(process.argv.slice(2));
const DRY_RUN = argv.has('--dry-run');
const CHECK = argv.has('--check');
const ORIGIN = (process.env.PORTFOLIO_API || 'https://portfolio.binarycastle.net').replace(
  /\/+$/,
  '',
);

const serialise = (value) => `${JSON.stringify(value, null, 2)}\n`;

async function setOutput(key, value) {
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
}

async function fetchSite() {
  const url = `${ORIGIN}/api/site/`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`${url} answered ${res.status}`);
      return await res.json();
    } catch (error) {
      if (attempt >= 3) throw error;
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }
  }
}

async function main() {
  console.log(`Syncing from ${ORIGIN}/api/site/`);
  let raw;
  try {
    raw = await fetchSite();
  } catch (error) {
    // The backend being unreachable must not fail the build: keep the snapshot.
    console.error(`\n  Backend unreachable: ${error.message}\n  Keeping the committed snapshot.`);
    await setOutput('sync_changed', 'false');
    if (CHECK) process.exit(0);
    return;
  }

  const parsed = siteSchema.safeParse(raw);
  if (!parsed.success) {
    console.error('\n  The backend answered, but not in the expected shape:');
    for (const issue of parsed.error.issues.slice(0, 20))
      console.error(`    ${issue.path.join('.')}: ${issue.message}`);
    process.exit(1);
  }

  // Stable order, so a sync that changes nothing writes nothing.
  const site = parsed.data;
  const next = serialise(site);
  const previous = await readFile(siteFile, 'utf8').catch(() => '');
  const changed = next !== previous;
  const counts = {
    projects: site.projects.length,
    experiences: site.experiences.length,
    stack: site.stack.length,
  };
  console.log(
    `  ${counts.projects} projects, ${counts.experiences} roles, ${counts.stack} technologies — ${changed ? 'changed' : 'unchanged'}`,
  );

  if (CHECK) {
    if (changed) {
      console.error('\n  The snapshot is stale: run `npm run sync` and commit src/data/.');
      process.exit(1);
    }
    return;
  }
  await setOutput('sync_changed', String(changed && !DRY_RUN));
  if (DRY_RUN || !changed) return;

  await writeFile(siteFile, next);
  await writeFile(
    metaFile,
    serialise({ syncedAt: new Date().toISOString(), source: `${ORIGIN}/api/site/`, counts }),
  );
  console.log('  wrote src/data/site.json');
}

await main();
