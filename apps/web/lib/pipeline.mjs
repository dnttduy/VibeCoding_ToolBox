export const contracts = new Map([
  [1, ['json', 'json']],
  [3, ['json', 'json']],
  [6, ['json', 'csv']],
  [61, ['text', 'text']],
  [62, ['text', 'text']],
  [63, ['text', 'text']],
  [64, ['text', 'text']],
  [65, ['text', 'text']],
  [76, ['text', 'base64']],
  [77, ['base64', 'text']],
]);

export function validateSteps(ids) {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 12 || ids.some(id => !contracts.has(id))) {
    throw new Error('Choose between 1 and 12 supported steps.');
  }
  for (let index = 1; index < ids.length; index++) {
    const incoming = contracts.get(ids[index])[0];
    const outgoing = contracts.get(ids[index - 1])[1];
    if (incoming !== 'text' && incoming !== outgoing) throw new Error('Incompatible format at step ' + (index + 1) + '.');
  }
  return ids;
}

export function importPipeline(serialized) {
  if (serialized.length > 4096) throw new Error('Workflow exceeds 4,096 characters.');
  const parsed = JSON.parse(serialized);
  if (!parsed || parsed.version !== 1) throw new Error('Unsupported workflow version.');
  return validateSteps(parsed.steps);
}

export async function runPipeline(ids, input, execute, signal) {
  validateSteps(ids);
  let output = input;
  for (const [index, id] of ids.entries()) {
    signal.throwIfAborted();
    try { output = await execute(id, output); }
    catch (cause) { throw new Error('Step ' + (index + 1) + ': ' + (cause instanceof Error ? cause.message : String(cause)), {cause}); }
  }
  signal.throwIfAborted();
  return output;
}
