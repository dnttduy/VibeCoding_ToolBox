import { Shell } from '../../../components/shell';
import { Discover } from '../../../components/discover';
import { pick } from '../../../lib/content';
import { alternates, getLocale } from '../../../lib/pages';

type Props = { params: Promise<{lang: string}> };
export async function generateMetadata({params}: Props) {
  const locale = await getLocale(params);
  return { title: pick(locale, 'Yêu thích', 'Favorites', 'お気に入り'), alternates: alternates('/favorites/', locale) , robots: { index: false, follow: true } };
}
export default async function Page({params}: Props) {
  const locale = await getLocale(params);
  return <Shell locale={locale}><Discover locale={locale} favorites/></Shell>;
}
