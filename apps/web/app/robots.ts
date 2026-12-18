import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  return site
    ? { rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/*/favorites/', '/*/pipeline/'] }, sitemap: new URL('/sitemap.xml', site).href }
    : { rules: { userAgent: '*', disallow: '/' } };
}
