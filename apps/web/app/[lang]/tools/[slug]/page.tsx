import { notFound } from 'next/navigation';
import { Shell } from '../../../../components/shell';
import { Workbench } from '../../../../components/workbench';
import { catalog, describe, getTool } from '../../../../lib/content';
import { alternates, getLocale } from '../../../../lib/pages';

type Props = { params: Promise<{lang: string; slug: string}> };
export function generateStaticParams() { return catalog.map(({slug}) => ({slug})); }
async function resolve({params}: Props) {
  const locale = await getLocale(params);
  const tool = getTool((await params).slug);
  if (!tool) notFound();
  return {locale, tool};
}
export async function generateMetadata(props: Props) {
  const {locale, tool} = await resolve(props);
  const description = describe(locale, tool);
  return { title: tool[locale], description, alternates: alternates('/tools/' + tool.slug + '/', locale), openGraph: { title: tool[locale], description } };
}
export default async function Page(props: Props) {
  const {locale, tool} = await resolve(props);
  return <Shell locale={locale}><Workbench locale={locale} tool={tool}/></Shell>;
}
