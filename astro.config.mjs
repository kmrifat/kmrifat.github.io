// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import { SITE_URL } from './src/lib/site-url.mjs';

// GitHub Pages serves `/projects/index.html` at `/projects/`, so `trailingSlash: 'always'`
// keeps our canonical URLs identical to what Pages actually hands out.
export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  build: { format: 'directory' },

  integrations: [
    react(),
    sitemap({
      // Leave out noindex pages: /cv/ and the redirect stubs for old URLs
      // (/project/<slug>/, /about/, /open-source/, /projects/<facet>/<slug>/).
      filter: (page) => {
        const path = new URL(page).pathname;
        return (
          !path.startsWith('/og/') &&
          path !== '/cv/' &&
          path !== '/about/' &&
          path !== '/open-source/' &&
          !/^\/project\/[^/]+\/$/.test(path) &&
          !/^\/projects\/[^/]+\/[^/]+\/$/.test(path)
        );
      },
    }),
  ],

  vite: {
    // `@astrojs/tailwind` peers cap at astro ^5 / tailwindcss ^3, so the Vite plugin
    // is the only supported path for Tailwind 4 here. Config is CSS-first via @theme.
    plugins: [tailwindcss()],
  },

  image: {
    // Project covers and screenshots are served by the backend (R2, via /media/).
    remotePatterns: [{ protocol: 'https', hostname: 'portfolio.binarycastle.net' }],
  },
});
