/**
 * Generates static Open Graph cards into public/og/ from src/data/site.json.
 *
 * Written with sharp rather than astro-og-canvas: that package's `OGImageRoute`
 * exports `getStaticPaths` via destructuring, which Astro 7's route analysis
 * does not detect, so the route never builds. Rendering the cards here instead
 * removes the dependency entirely and keeps the output fully deterministic.
 *
 * Cards are typographic: project cards wear the project's own two colours,
 * so they need no screenshots.
 *
 * Run:  node scripts/generate-og.mjs   (wired into `npm run build`)
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public/og');

const WIDTH = 1200;
const HEIGHT = 630;

/** XML-escapes text destined for an SVG text node. */
const esc = (text) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Greedy word wrap.
 *
 * SVG has no text flow, so lines have to be measured and broken manually. The
 * per-character width is an approximation tuned for the font size in use — good
 * enough for a card, and it avoids shipping a font-metrics library.
 */
function wrap(text, maxChars, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > maxChars && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = candidate;
    }
  }

  if (lines.length < maxLines && line) lines.push(line);

  // Ellipsise if we ran out of room.
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[\s,.;:-]+$/, '')}…`;
  }

  return lines;
}

/** Cards wear the site's ink, or a project's own two colours. */
function card({
  title,
  description,
  eyebrow,
  from = '#15171B',
  to = '#2A2D33',
  accent = '#FF6A4D',
}) {
  const titleLines = wrap(title, 26, 3);
  const descLines = description ? wrap(description, 58, 2) : [];

  const titleSize = titleLines.length > 2 ? 62 : 72;
  const titleTop = 250 - (titleLines.length - 1) * (titleSize * 0.55);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${esc(from)}"/>
      <stop offset="1" stop-color="${esc(to)}"/>
    </linearGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.35"/>
    </linearGradient>
  </defs>

  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#shade)"/>

  <text x="82" y="132" font-family="Helvetica, Arial, sans-serif" font-size="24"
        font-weight="600" letter-spacing="3" fill="${esc(accent)}">${esc(eyebrow.toUpperCase())}</text>

  ${titleLines
    .map(
      (line, index) =>
        `<text x="82" y="${titleTop + index * titleSize * 1.16}" font-family="Helvetica, Arial, sans-serif" ` +
        `font-size="${titleSize}" font-weight="700" letter-spacing="-1.5" fill="#FFFFFF">${esc(line)}</text>`,
    )
    .join('\n  ')}

  ${descLines
    .map(
      (line, index) =>
        `<text x="82" y="${470 + index * 44}" font-family="Helvetica, Arial, sans-serif" ` +
        `font-size="32" fill="#FFFFFF" fill-opacity="0.78">${esc(line)}</text>`,
    )
    .join('\n  ')}

  <text x="82" y="574" font-family="Helvetica, Arial, sans-serif" font-size="26"
        fill="#FFFFFF" fill-opacity="0.6">kmrifat.github.io</text>
</svg>`;
}

let written = 0;

async function write(slug, options) {
  written += 1;
  const path = join(outDir, `${slug}.png`);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(
    path,
    await sharp(Buffer.from(card(options)))
      .png({ compressionLevel: 9 })
      .toBuffer(),
  );
  return path;
}

const site = JSON.parse(await readFile(join(root, 'src/data/site.json'), 'utf8'));
const { profile, projects } = site;
const plain = (text) => String(text ?? '').replace(/\*/g, '');

await mkdir(outDir, { recursive: true });

await write('index', {
  eyebrow: profile.role,
  title: profile.name,
  description: plain(profile.headline),
});

await write('projects', {
  eyebrow: 'Work',
  title: `${projects.length} projects`,
  description: 'Products, client platforms and open source.',
});

const CATEGORY = {
  saas: 'SaaS',
  healthcare: 'Healthcare',
  ecommerce: 'E-commerce',
  mobility: 'Mobility',
  hr: 'HR',
  realtime: 'Real-time',
  education: 'Education',
  tooling: 'Tooling',
};
for (const project of projects) {
  await write(`projects/${project.slug}`, {
    eyebrow:
      project.kind === 'open_source'
        ? 'Open source'
        : `Case study${CATEGORY[project.category] ? ` · ${CATEGORY[project.category]}` : ''}`,
    title: project.name,
    description: project.tagline,
    from: project.colorPrimary,
    to: project.colorSecondary,
    accent: '#FFFFFF',
  });
}

console.log(`  generated ${written} OG cards in public/og/`);
