import { describe, expect, it } from 'vitest';
import { emphasis, monthRange, yearRange } from './format';
import { markdown } from './markdown';
import { siteSchema } from './site-schema.mjs';
import snapshot from '../data/site.json';

describe('dates', () => {
  it('formats ranges, with "now" for current roles and nothing without dates', () => {
    expect(monthRange('2018-09-01', '2020-04-01')).toBe('Sep 2018 — Apr 2020');
    expect(monthRange('2017-07-01', null)).toBe('Jul 2017 — now');
    expect(yearRange('2018-09-01', '2020-04-01')).toBe('2018 — 2020');
    expect(yearRange('2021-01-01', '2021-06-01')).toBe('2021');
    expect(yearRange(null, null)).toBe('');
    expect(yearRange(null, null, 'CodeCanyon')).toBe('CodeCanyon');
  });
});

describe('headline emphasis', () => {
  it('splits *emphasised* words out for the accent colour', () => {
    expect(emphasis('teams *actually ship* — fast')).toEqual([
      { text: 'teams ', em: false },
      { text: 'actually ship', em: true },
      { text: ' — fast', em: false },
    ]);
  });
});

describe('markdown from the backend', () => {
  it('escapes HTML before adding any markup', () => {
    expect(markdown('<script>alert(1)</script> **bold**')).toBe(
      '<p>&lt;script&gt;alert(1)&lt;/script&gt; <strong>bold</strong></p>',
    );
  });

  it('renders paragraphs and lists, and only http(s) links', () => {
    expect(markdown('One\nline\n\n- a\n- b')).toBe(
      '<p>One line</p>\n<ul><li>a</li><li>b</li></ul>',
    );
    expect(markdown('[x](https://e.com) [y](javascript:alert(1))')).toBe(
      '<p><a href="https://e.com" rel="noopener">x</a> [y](javascript:alert(1))</p>',
    );
  });
});

describe('markdown images', () => {
  it('renders http(s) images and leaves other schemes as text', () => {
    expect(
      markdown(
        '![Dashboard](https://portfolio.binarycastle.net/media/admin-uploads/2026/12/a.png)',
      ),
    ).toBe(
      '<p><img src="https://portfolio.binarycastle.net/media/admin-uploads/2026/12/a.png" alt="Dashboard" loading="lazy" decoding="async"></p>',
    );
    expect(markdown('![x](javascript:alert(1))')).toBe('<p>![x](javascript:alert(1))</p>');
    expect(markdown('![a" onerror="x](https://e.com/a.png)')).not.toContain('onerror="x"');
  });
});

describe('content snapshot', () => {
  it('matches the backend schema the build relies on', () => {
    const site = siteSchema.parse(snapshot);
    expect(site.projects.length).toBeGreaterThan(0);
    expect(new Set(site.projects.map((p) => p.slug)).size).toBe(site.projects.length);
    for (const p of site.projects) expect(p.colorPrimary).toMatch(/^#[0-9a-f]{3,8}$/i);
  });
});
