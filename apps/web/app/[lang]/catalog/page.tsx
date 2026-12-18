import { Shell } from '../../../components/shell';
import { Discover } from '../../../components/discover';
import { pick } from '../../../lib/content';
import { alternates, getLocale } from '../../../lib/pages';

type Props = { params: Promise<{lang: string}> };
export async function generateMetadata({params}: Props) {
  const locale = await getLocale(params);
  return { title: pick(locale, 'Tất cả công cụ', 'All tools', 'すべてのツール'), alternates: alternates('/catalog/', locale) };
}
export default async function Page({params}: Props) {
  const locale = await getLocale(params);
  return <Shell locale={locale}><Discover locale={locale}/></Shell>;
}
