/**
 * The site's content: the snapshot of the backend's /api/site/ that
 * `npm run sync` writes to src/data/site.json. Parsed once with the same
 * schema the sync script validates against, so a hand-edited snapshot fails
 * the build instead of rendering a broken page.
 */
import raw from '../data/site.json';
import meta from '../data/sync-meta.json';
import { siteSchema } from './site-schema.mjs';

const site = siteSchema.parse(raw);

export type Site = typeof site;
export type Profile = Site['profile'];
export type Experience = Site['experiences'][number];
export type Project = Site['projects'][number];
export type Technology = Site['stack'][number];

export const profile = site.profile;
/** "Ask about my work": Ghuri AI's URL when the backend has the chat on, else null. */
export const chat = site.features.chat;
export const lastSyncedAt = (meta as { syncedAt: string }).syncedAt;

/** Current roles first, then the most recent. */
export const experiences: Experience[] = [...site.experiences].sort(
  (a, b) => Number(!b.endDate) - Number(!a.endDate) || b.startDate.localeCompare(a.startDate),
);

/** In the backend's order: featured first, then `order`. */
export const projects: Project[] = site.projects;
export const featuredProjects = projects.filter((p) => p.isFeatured);
export const openSource = projects
  .filter((p) => p.kind === 'open_source')
  .sort((a, b) => b.stars - a.stars);
export const otherWork = projects.filter((p) => !p.isFeatured && p.kind !== 'open_source');

export const projectBySlug = new Map(projects.map((p) => [p.slug, p]));
export const experienceById = new Map(site.experiences.map((e) => [e.id, e]));

const techByName = new Map(site.stack.map((t) => [t.slug, t]));
/** Technology display names for a project's slugs. */
export const techNames = (slugs: string[]) => slugs.map((s) => techByName.get(s)?.name ?? s);

export const STACK_GROUPS: Record<string, string> = {
  backend: 'Backend',
  frontend: 'Frontend',
  mobile: 'Mobile',
  data: 'Data',
  infra: 'Infrastructure',
  integrations: 'Integrations',
  tools: 'Tools',
};

/** The stack grouped for "What I work in", groups in a fixed order, empty ones left out. */
export const stackGroups = Object.entries(STACK_GROUPS)
  .map(([key, label]) => ({
    key,
    label,
    items: site.stack.filter((t) => t.group === key && t.showInStack),
  }))
  .filter((g) => g.items.length > 0);

export const CATEGORY_LABELS: Record<string, string> = {
  saas: 'SaaS',
  healthcare: 'Healthcare',
  ecommerce: 'E-commerce',
  mobility: 'Mobility',
  hr: 'HR',
  realtime: 'Real-time',
  education: 'Education',
  tooling: 'Tooling',
  other: 'Other',
};

export const KIND_LABELS: Record<string, string> = {
  product: 'Product',
  client: 'Client work',
  open_source: 'Open source',
  internal: 'Internal',
};

/** Filter chips for the work list: categories in use, plus open source. */
export const workFilters = [
  ...Object.entries(CATEGORY_LABELS)
    .filter(
      ([key]) =>
        key !== 'other' && projects.some((p) => p.category === key && p.kind !== 'open_source'),
    )
    .map(([key, label]) => ({ key, label })),
  ...(openSource.length ? [{ key: 'open_source', label: 'Open source' }] : []),
];

/** The project after `slug` in the list, wrapping round: the case study's "next" link. */
export function nextProject(
  slug: string,
  pool: Project[] = projects.filter((p) => p.kind !== 'open_source'),
) {
  const i = pool.findIndex((p) => p.slug === slug);
  return pool.length > 1 ? pool[(i + 1) % pool.length] : undefined;
}
