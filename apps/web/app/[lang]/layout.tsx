import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { isLocale, locales } from '../../lib/content';
import '../styles.css';

export const metadata: Metadata = {
  title: { default: 'DevToolBox', template: '%s · DevToolBox' },
  description: 'All your developer tools in one place.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg' },
};
export const viewport: Viewport = { themeColor: '#f7f8fc' };

export function generateStaticParams() {
  return locales.map(lang => ({ lang }));
}

export default async function RootLayout({ children, params }: { children: ReactNode; params: Promise<{lang?: string}> }) {
  const { lang } = await params;
  return <html lang={lang && isLocale(lang) ? lang : 'vi'} suppressHydrationWarning><body>{children}</body></html>;
}
