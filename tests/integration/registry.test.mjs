import test from 'node:test';
import assert from 'node:assert/strict';
import registry from '../../apps/web/lib/generated.json' with {type:'json'};
import {tools as core} from '../../packages/tools/core.mjs';
import {tools as jp} from '../../packages/tools/japan-qa.mjs';
import {tools as dev} from '../../packages/tools/developer.mjs';
import { validateSteps, importPipeline, runPipeline } from '../../apps/web/lib/pipeline.mjs';

const descriptors = [...core, ...jp, ...dev];
test('registry includes only real descriptors and stable catalog has 245 IDs', () => {
  assert.equal(registry.planned.length, 245);
  assert.deepEqual(registry.ready.map(tool => tool.id), descriptors.map(tool => tool.id).sort((a,b) => a-b));
  assert.equal(new Set(registry.planned.map(tool => tool.slug)).size, 245);
});
for (const tool of descriptors.filter(tool => tool.example !== undefined)) {
  test('registry example #' + tool.id + ' returns text with UI defaults', async () => {
    assert.ok(tool.en && tool.vi && tool.ja);
    const defaults = Object.fromEntries((tool.options ?? []).map(({key,values}) => [key, values[0]]));
    const output = await tool.run(tool.example, tool.secondaryExample ?? '', defaults, 'vi');
    assert.equal(typeof output, 'string');
  });
}
test('pipeline enforces formats and handles cancel before a step', async () => {
  assert.deepEqual(importPipeline('{"version":1,"steps":[76,77]}'), [76,77]);
  assert.throws(() => validateSteps([76,1]), /Incompatible/);
  assert.throws(() => importPipeline('{"version":2,"steps":[1]}'), /version/);
  const abort = new AbortController();
  const execute = async (id, value) => descriptors.find(tool => tool.id === id).run(value, '', {});
  assert.equal(await runPipeline([76,77], 'Tiếng Việt・日本語', execute, abort.signal), 'Tiếng Việt・日本語');
  abort.abort();
  await assert.rejects(runPipeline([76], 'data', execute, abort.signal), {name:'AbortError'});
});

test('file checksum, metadata and comparison retain raw byte semantics', async () => {
  const a = new File(['abc'], 'a.txt', {type:'text/plain',lastModified:0});
  const b = new File(['abd'], 'b.txt', {type:'text/plain',lastModified:0});
  const run = (id,files) => descriptors.find(tool => tool.id === id).runFiles(files,{});
  assert.equal(await run(242,[a]),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(JSON.parse(await run(244,[a])).lastModifiedUtc,'1970-01-01T00:00:00.000Z');
  assert.equal(JSON.parse(await run(245,[a,b])).firstDifferentByteOffset,2);
  assert.equal(JSON.parse(await run(245,[a,a])).identical,true);
});
