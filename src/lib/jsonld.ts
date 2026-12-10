/**
 * Structured data: connects the person, the site and the work into one graph
 * for search engines. Only confirmed profile URLs go into `sameAs`.
 */
import { SITE, confirmedSocialUrls } from './site';
import { profile, type Experience, type Project } from './site-data';
import { plain } from './format';

const PERSON_ID = `${SITE.url}/#person`;
const SITE_ID = `${SITE.url}/#website`;

export function personSchema(experiences: Experience[] = [], knowsAbout: string[] = []) {
  const current = experiences.find((e) => !e.endDate);
  const sameAs = confirmedSocialUrls();
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: profile.name,
    url: `${SITE.url}/`,
    jobTitle: profile.role,
    description: plain(profile.headline),
    ...(profile.email && { email: `mailto:${profile.email}` }),
    ...(current && {
      worksFor: {
        '@type': 'Organization',
        name: current.organization,
        ...(current.organizationUrl && { url: current.organizationUrl }),
      },
    }),
    ...(knowsAbout.length > 0 && { knowsAbout }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}

export function websiteSchema() {
  return {
    '@type': 'WebSite',
    '@id': SITE_ID,
    url: `${SITE.url}/`,
    name: profile.name,
    publisher: { '@id': PERSON_ID },
  };
}

export function projectSchema(project: Project, techNames: string[]) {
  return {
    '@type': 'CreativeWork',
    '@id': `${SITE.url}/projects/${project.slug}/#work`,
    name: project.name,
    url: `${SITE.url}/projects/${project.slug}/`,
    description: project.tagline || undefined,
    creator: { '@id': PERSON_ID },
    ...(techNames.length > 0 && { keywords: techNames.join(', ') }),
    ...(project.liveUrl && { sameAs: project.liveUrl }),
  };
}

export const graph = (...nodes: object[]) => ({
  '@context': 'https://schema.org',
  '@graph': nodes,
});
