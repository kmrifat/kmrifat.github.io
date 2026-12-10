import { describe, expect, it } from 'vitest';
import site from '../data/site.json';
import { contrast, techIcon } from './tech-icons';

describe('techIcon', () => {
  const icons = site.stack.map((t) => techIcon(t.slug)).filter((i) => i !== null);

  it('has a logo for the technologies on the site', () => {
    expect(icons.length).toBeGreaterThan(0);
    expect(techIcon('laravel')?.light).toBe('#ff2d20');
  });

  it('falls back to none for one it does not know', () => {
    expect(techIcon('not-a-technology')).toBeNull();
  });

  it('keeps every logo visible on its card in both themes', () => {
    for (const i of icons) {
      expect(contrast(i.light.slice(1), 'ffffff')).toBeGreaterThanOrEqual(3);
      expect(contrast(i.dark.slice(1), '17191d')).toBeGreaterThanOrEqual(3);
    }
  });
});
