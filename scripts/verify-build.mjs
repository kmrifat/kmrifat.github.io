/**
 * Publication gate.
 *
 * Runs after `astro build` in CI and refuses to let a structurally broken site
 * reach GitHub Pages. This exists because a static build can "succeed" while
 * producing an empty catalogue — if the content snapshot were ever truncated,
 * Astro would happily emit a valid but contentless site, and nothing else in the
 * pipeline would notice.
 *
 * Exit 0 = safe to publish. Exit 1 = do not deploy.
 */
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

const failures = [];
const notes = [];

const exists = async (path) => {
  try {
    return await stat(path);
  } catch {
    return null;
  }
};

const read = async (path) => {
  try {
    return await readFile(path, 'utf8');
  } catch {
    return null;
  }
};

// ---------------------------------------------------------------- core files

const home = await read(join(dist, 'index.html'));
if (!home) {
  failures.push('dist/index.html is missing');
} else if (home.length < 1024) {
  failures.push(`dist/index.html is only ${home.length} bytes — almost certainly empty`);
} else if (!/<h1[\s>]/.test(home)) {
  failures.push('dist/index.html has no <h1> — the page rendered without content');
}

if (!(await exists(join(dist, '404.html')))) {
  failures.push('dist/404.html is missing — GitHub Pages needs it for unknown paths');
}

// Without .nojekyll, GitHub Pages hides every directory beginning with an
// underscore, which silently breaks all of /_astro/.
if (!(await exists(join(dist, '.nojekyll')))) {
  failures.push('dist/.nojekyll is missing — /_astro/ assets would 404 on Pages');
}

if (!(await exists(join(dist, 'sitemap-index.xml')))) {
  failures.push('dist/sitemap-index.xml is missing');
}

// The kill switch must survive every build, at exactly this path, or visitors
// carrying the 2022 service worker keep getting served the old site.
const sw = await read(join(dist, 'sw.js'));
if (!sw) {
  failures.push('dist/sw.js is missing — the old service worker would never be unregistered');
} else if (!sw.includes('unregister')) {
  failures.push('dist/sw.js does not call unregister() — it is not the kill switch');
}

// ------------------------------------------------------------ the catalogue

const snapshot = await read(join(root, 'src/data/site.json'));
let site = null;
try {
  site = snapshot ? JSON.parse(snapshot) : null;
} catch {
  failures.push('src/data/site.json is not valid JSON');
}

const published = site?.projects ?? [];
if (published.length === 0) {
  failures.push('src/data/site.json has no projects — refusing to publish an empty site');
} else {
  // Every project is listed on /projects/ (filtering only hides cards) and has its own page.
  const listing = await read(join(dist, 'projects/index.html'));
  const rendered = new Set(
    [...(listing ?? '').matchAll(/data-project="([^"]+)"/g)].map((m) => m[1]),
  );
  if (!listing) failures.push('dist/projects/index.html is missing');
  else if (rendered.size !== published.length)
    failures.push(
      `dist/projects/index.html lists ${rendered.size} projects, expected ${published.length}`,
    );
  else notes.push(`work list: ${rendered.size}/${published.length} projects`);

  const missing = [];
  for (const p of published)
    if (!(await exists(join(dist, 'projects', p.slug, 'index.html')))) missing.push(p.slug);
  if (missing.length) failures.push(`case-study pages missing for: ${missing.join(', ')}`);
  else notes.push(`case studies: ${published.length} pages`);

  const featured = published.filter((p) => p.isFeatured).length;
  const homeCards = (home?.match(/data-project=/g) ?? []).length;
  if (featured && homeCards < featured)
    failures.push(`the home page shows ${homeCards} project cards, expected at least ${featured}`);
}

if (!(await read(join(dist, 'cv/index.html')))?.includes(site?.profile?.name ?? '\u0000')) {
  failures.push('dist/cv/index.html is missing or does not carry the profile name');
}

// ------------------------------------------------------------------- report

for (const note of notes) console.log(`  · ${note}`);

if (failures.length > 0) {
  console.error('\nBuild verification FAILED:');
  for (const failure of failures) console.error(`  ✗ ${failure}`);
  console.error('\nRefusing to publish.');
  process.exit(1);
}

console.log('\nBuild verified — safe to publish.');
