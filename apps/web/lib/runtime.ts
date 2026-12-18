import type { Label, Locale, Tool } from './content';

export type ToolLabel = string | Label;
export type Descriptor = {
  id: number;
  en: string;
  vi: string;
  ja: string;
  run: (input: string, secondary: string, options: Record<string, string>, locale?: Locale) => string | Promise<string>;
  example?: string;
  secondaryLabel?: ToolLabel;
  secondaryExample?: string;
  inputLabel?: ToolLabel;
  options?: { key: string; label: ToolLabel; values: string[] }[];
  extension?: string;
  download?: (output: string) => Blob;
  guide?: ToolLabel;
  fileMode?: 'single' | 'pair';
  accept?: string;
  runFiles?: (files: File[], options: Record<string, string>) => string | Promise<string>;
};
const loaders = {
  core: () => import('../../../packages/tools/core.mjs'),
  'japan-qa': () => import('../../../packages/tools/japan-qa.mjs'),
  developer: () => import('../../../packages/tools/developer.mjs'),
  extras: () => import('../../../packages/tools/extras.mjs'),
};
export async function getDescriptor(tool: Tool): Promise<Descriptor> {
  const loader = loaders[tool.group as keyof typeof loaders] as () => Promise<{tools: Descriptor[]}>;
  const descriptor = (await loader()).tools.find(item => item.id === tool.id);
  if (!descriptor) throw new Error('Tool unavailable');
  return descriptor;
}
export const textLabel = (label: ToolLabel | undefined, locale: Locale, fallback = '') =>
  typeof label === 'string' ? label : label?.[locale] ?? fallback;
