import type { MetadataRoute } from 'next';
import { catalog, locales } from '../lib/content';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!site) return [];
  const origin = new URL(site).origin;
  const paths = ['/', '/catalog/', '/about/', ...catalog.map(tool => '/tools/' + tool.slug + '/')];
  return paths.flatMap(path => locales.map(locale => ({
    url: origin + '/' + locale + path,
    alternates: { languages: Object.fromEntries(locales.map(lang => [lang, origin + '/' + lang + path])) },
  })));
}
