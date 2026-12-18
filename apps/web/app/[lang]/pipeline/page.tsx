import { Shell } from '../../../components/shell';
import { Pipeline } from '../../../components/pipeline';
import { pick } from '../../../lib/content';
import { alternates, getLocale } from '../../../lib/pages';

type Props = { params: Promise<{lang: string}> };
export async function generateMetadata({params}: Props) {
  const locale = await getLocale(params);
  return { title: pick(locale, 'Pipeline', 'Pipeline', 'Pipeline'), alternates: alternates('/pipeline/', locale) , robots: { index: false, follow: true } };
}
export default async function Page({params}: Props) {
  const locale = await getLocale(params);
  return <Shell locale={locale}><Pipeline locale={locale}/></Shell>;
}
