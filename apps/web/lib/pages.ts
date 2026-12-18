import { notFound } from 'next/navigation';
import { isLocale, locales } from './content';

export async function getLocale(params: Promise<{lang: string}>) {
  const {lang} = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}
export function alternates(path: string, current: string) {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!site) return {};
  const origin = new URL(site).origin;
  const languages = Object.fromEntries(locales.map(locale => [locale, origin + '/' + locale + path]));
  return { canonical: languages[current], languages: { ...languages, 'x-default': languages.vi } };
}
