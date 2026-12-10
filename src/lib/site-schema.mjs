/**
 * The shape of the backend's /api/site/ response (portfolio-api, GhuriJS on
 * Workers). Plain .mjs so the Node sync script and the Astro build share it.
 */
import { z } from 'zod';

const nullableUrl = z
  .string()
  .nullable()
  .optional()
  .transform((v) => v || null);

export const linkSchema = z.object({ label: z.string(), url: z.string() });
export const statSchema = z.object({ value: z.string(), label: z.string() });

export const profileSchema = z.object({
  id: z.number(),
  name: z.string(),
  shortName: z.string().default(''),
  headline: z.string(),
  role: z.string(),
  bio: z.string().default(''),
  location: z.string().default(''),
  email: z.string().default(''),
  isAvailable: z.boolean(),
  availabilityNote: z.string().default(''),
  links: z.array(linkSchema).default([]),
  stats: z.array(statSchema).default([]),
  resumeUrl: z.string().default(''),
});

export const technologySchema = z.object({
  id: z.number(),
  name: z.string(),
  slug: z.string(),
  group: z.string(),
  showInStack: z.boolean(),
  order: z.number(),
});

export const experienceSchema = z.object({
  id: z.number(),
  title: z.string(),
  organization: z.string(),
  organizationUrl: z.string().default(''),
  location: z.string().default(''),
  startDate: z.string(),
  endDate: z.string().nullable(),
  summary: z.string().default(''),
  highlights: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
  isPublished: z.boolean(),
  order: z.number(),
});

export const sectionSchema = z.object({
  id: z.number(),
  heading: z.string(),
  body: z.string(),
  imageUrl: nullableUrl,
  order: z.number(),
});

export const screenshotSchema = z.object({
  id: z.number(),
  imageUrl: nullableUrl,
  caption: z.string().default(''),
  order: z.number(),
});

export const projectSchema = z.object({
  id: z.number(),
  name: z.string(),
  slug: z.string(),
  tagline: z.string().default(''),
  summary: z.string().default(''),
  kind: z.string(),
  category: z.string(),
  role: z.string().default(''),
  experience: z.number().nullable(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  periodLabel: z.string().default(''),
  technologies: z.array(z.string()).default([]),
  colorPrimary: z.string(),
  colorSecondary: z.string(),
  coverUrl: nullableUrl,
  liveUrl: z.string().default(''),
  repoUrl: z.string().default(''),
  outcomes: z.array(statSchema).default([]),
  stars: z.number().default(0),
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
  order: z.number(),
  sections: z.array(sectionSchema).default([]),
  screenshots: z.array(screenshotSchema).default([]),
});

/** What the backend switches on for the site. `chat` is null until Ghuri AI is configured there. */
export const featuresSchema = z
  .object({ chat: z.object({ ghuriAiUrl: z.string().url() }).nullable().default(null) })
  .default({ chat: null });

export const siteSchema = z.object({
  features: featuresSchema,
  profile: profileSchema,
  experiences: z.array(experienceSchema),
  stack: z.array(technologySchema),
  projects: z.array(projectSchema).min(1, 'the backend returned no projects'),
});

export const syncMetaSchema = z.object({
  syncedAt: z.string(),
  source: z.string(),
  counts: z.record(z.string(), z.number()),
});
