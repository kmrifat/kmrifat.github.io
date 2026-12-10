/**
 * Brand logos for "What I work in": SVG paths from Simple Icons (CC0), inlined
 * at build time, so the page makes no request for them. Keyed by the
 * technology's slug in the backend; one without a logo keeps the accent dot.
 */
import {
  siAngular,
  siBootstrap,
  siCelery,
  siClaude,
  siClaudecode,
  siCloudflareworkers,
  siDart,
  siDigitalocean,
  siDjango,
  siDrizzle,
  siFlutter,
  siGooglegemini,
  siGooglemaps,
  siHono,
  siKotlin,
  siLaravel,
  siMailgun,
  siModelcontextprotocol,
  siMysql,
  siNuxt,
  siOpenjdk,
  siOpenrouter,
  siPaypal,
  siPhp,
  siPostgresql,
  siPusher,
  siPython,
  siReact,
  siRedis,
  siSass,
  siSelenium,
  siShopify,
  siStripe,
  siTailwindcss,
  siTypescript,
  siVercel,
  siVuedotjs,
  siWebrtc,
  type SimpleIcon,
} from 'simple-icons';

const ICONS: Record<string, SimpleIcon> = {
  angular: siAngular,
  bootstrap: siBootstrap,
  celery: siCelery,
  'claude-api': siClaude,
  'claude-code': siClaudecode,
  'cloudflare-workers': siCloudflareworkers,
  dart: siDart,
  digitalocean: siDigitalocean,
  django: siDjango,
  'django-channel': siDjango,
  'django-q': siDjango,
  'django-rest-framework': siDjango,
  drizzle: siDrizzle,
  flutter: siFlutter,
  gemini: siGooglegemini,
  'google-map': siGooglemaps,
  hono: siHono,
  java: siOpenjdk,
  'kotlin-multiplatform': siKotlin,
  laravel: siLaravel,
  'laravel-backpack': siLaravel,
  mailgun: siMailgun,
  mcp: siModelcontextprotocol,
  mysql: siMysql,
  nuxt: siNuxt,
  openrouter: siOpenrouter,
  paypal: siPaypal,
  // An extension of PostgreSQL, with no mark of its own.
  pgvector: siPostgresql,
  php: siPhp,
  postgresql: siPostgresql,
  pusher: siPusher,
  python: siPython,
  react: siReact,
  redis: siRedis,
  sass: siSass,
  selenium: siSelenium,
  shopify: siShopify,
  stripe: siStripe,
  'tailwind-css': siTailwindcss,
  typescript: siTypescript,
  // Built on Vercel; the SDK uses the company's mark.
  'vercel-ai-sdk': siVercel,
  vue: siVuedotjs,
  'vue-js': siVuedotjs,
  vuex: siVuedotjs,
  webrtc: siWebrtc,
};

type Rgb = [number, number, number];
const parse = (hex: string): Rgb => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(parse(a)), luminance(parse(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** `hex` moved towards `towards` just far enough to stand out on `surface` (3:1, WCAG for graphics). */
export function readable(hex: string, surface: string, towards: string): string {
  const from = parse(hex);
  const to = parse(towards);
  for (let t = 0; t < 1; t += 0.05) {
    const mixed = from.map((v, i) =>
      Math.round(v + (to[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    );
    if (contrast(mixed.join(''), surface) >= 3) return mixed.join('');
  }
  return towards;
}

/** A technology's logo with its brand colour for each theme (--surface and --ink in global.css). */
export function techIcon(slug: string) {
  const icon = ICONS[slug];
  if (!icon) return null;
  return {
    path: icon.path,
    light: `#${readable(icon.hex, 'ffffff', '15171b')}`,
    // A black mark is drawn in the text colour on dark, as its brand does, rather than in grey.
    dark: `#${luminance(parse(icon.hex)) < 0.03 ? 'f2f1ec' : readable(icon.hex, '17191d', 'f2f1ec')}`,
  };
}
