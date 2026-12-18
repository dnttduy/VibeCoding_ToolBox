import { readFile, writeFile } from 'node:fs/promises';

const prompt = await readFile(new URL('../.agent/MASTER_REQUIREMENTS.md', import.meta.url), 'utf8');
const records = [];
let category = '';
for (const line of prompt.split('\n')) {
  const heading = /^### 6\.(\d+)\. /.exec(line);
  if (heading) category = heading[1];
  const tool = /^(\d+)\. (.+)$/.exec(line);
  if (category && line.startsWith('## 7.')) break;
  if (category && tool) {
    const en = tool[2].trim();
    const slug = en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    records.push({ id: Number(tool[1]), en, slug, category: Number(category) });
  }
}
if (records.length !== 245 || records.some(({id}, index) => id !== index + 1) || new Set(records.map(x => x.slug)).size !== 245) {
  throw new Error('Tool requirements are inconsistent');
}
const installed = new Map();
for (const group of ['core', 'japan-qa', 'developer', 'extras']) {
  const url = new URL('../packages/tools/' + group + '.mjs', import.meta.url);
  try {
    await readFile(url);
  } catch (error) {
    if (error.code === 'ENOENT') continue;
    throw error;
  }
  for (const descriptor of (await import(url.href)).tools) {
    if (installed.has(descriptor.id) || !records[descriptor.id - 1]) throw new Error('Invalid or duplicate tool ID ' + descriptor.id);
    installed.set(descriptor.id, { group, vi: descriptor.vi, ja: descriptor.ja });
  }
}
const catalog = { planned: records, ready: records.filter(x => installed.has(x.id)).map(x => ({...x, ...installed.get(x.id)})) };
await writeFile(new URL('../apps/web/lib/generated.json', import.meta.url), JSON.stringify(catalog, null, 2) + '\n');
console.log(catalog.ready.length + ' implemented descriptors');
