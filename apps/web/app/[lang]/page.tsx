import { Shell } from '../../components/shell';
import { Home } from '../../components/discover';
import { pick } from '../../lib/content';
import { alternates, getLocale } from '../../lib/pages';

type Props = { params: Promise<{lang: string}> };
export async function generateMetadata({params}: Props) {
  const locale = await getLocale(params);
  return { title: pick(locale, 'Trang chủ', 'Home', 'ホーム'), alternates: alternates('/', locale) };
}
export default async function Page({params}: Props) {
  const locale = await getLocale(params);
  return <Shell locale={locale}><Home locale={locale}/></Shell>;
}
