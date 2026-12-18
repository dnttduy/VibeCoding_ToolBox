'use client';

import { ArrowDown, ArrowUp, Download, GitBranch, Play, Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { catalog, pick, type Locale } from '../lib/content';
import { contracts, importPipeline, runPipeline } from '../lib/pipeline.mjs';
import { getDescriptor } from '../lib/runtime';
import { downloadBlob } from './workbench';

export function Pipeline({ locale }: { locale: Locale }) {
  const t = (vi: string, en: string, ja: string) => pick(locale, vi, en, ja);
  const choices = catalog.filter(tool => contracts.has(tool.id));
  const [steps, setSteps] = useState<number[]>([]);
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState(choices[0]?.id ?? 0);
  const controller = useRef<AbortController | null>(null);
  const upload = useRef<HTMLInputElement>(null);

  function move(index: number, delta: number) {
    const next = [...steps];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    setSteps(next);
  }

  async function run() {
    const next = new AbortController();
    controller.current = next;
    setRunning(true);
    setOutput('');
    setError('');
    try {
      setOutput(await runPipeline(steps, input, async (id: number, value: string) => {
        await new Promise(resolve => setTimeout(resolve, 0));
        next.signal.throwIfAborted();
        const tool = choices.find(item => item.id === id);
        if (!tool) throw new Error(t('Công cụ chưa có sẵn.', 'Tool unavailable.', 'ツールが利用できません。'));
        const descriptor = await getDescriptor(tool);
        const options = Object.fromEntries((descriptor.options ?? []).map(option => [option.key, option.values[0]]));
        return descriptor.run(value, '', options, locale);
      }, next.signal));
    } catch (reason) {
      setError(next.signal.aborted ? t('Đã hủy.', 'Cancelled.', 'キャンセルしました。') : reason instanceof Error ? reason.message : String(reason));
    } finally { setRunning(false); controller.current = null; }
  }

  return <section className="interior">
    <div className="page-heading"><div className="section-title"><GitBranch size={25}/><h1>Pipeline</h1></div><p>{t('Kết nối các công cụ xử lý văn bản. Đầu ra của bước trước là đầu vào của bước tiếp theo.', 'Chain text tools. Each step passes its output to the next step.', 'テキスト処理を組み合わせます。各ステップの出力が次の入力になります。')}</p></div>
    <div className="pipeline-settings">
      <div className="filter-bar"><select aria-label={t('Công cụ cho bước mới', 'Tool for new step', '追加するツール')} value={selected} onChange={event => setSelected(Number(event.target.value))}>{choices.map(tool => <option key={tool.id} value={tool.id}>{tool[locale]}</option>)}</select><button className="button" disabled={!selected || steps.length >= 12 || running} onClick={() => setSteps([...steps, selected])}><Plus size={18}/>{t('Thêm bước', 'Add step', '追加')}</button></div>
      <ol className="steps">{steps.map((id, index) => <li key={index}><span>{choices.find(item => item.id === id)?.[locale] ?? id}</span><small>{contracts.get(id)?.join(' → ')}</small><button className="icon-button" onClick={() => move(index, -1)} disabled={running || index === 0} aria-label={t('Di chuyển lên', 'Move up', '上へ')}><ArrowUp size={17}/></button><button className="icon-button" onClick={() => move(index, 1)} disabled={running || index === steps.length - 1} aria-label={t('Di chuyển xuống', 'Move down', '下へ')}><ArrowDown size={17}/></button><button className="icon-button" disabled={running} onClick={() => setSteps(steps.filter((_, position) => position !== index))} aria-label={t('Xóa bước', 'Remove step', '削除')}><Trash2 size={17}/></button></li>)}</ol>
      {steps.length === 0 && <p>{t('Thêm bước đầu tiên để chạy pipeline.', 'Add a first step to run the pipeline.', '最初のステップを追加してください。')}</p>}
      <div className="filter-bar"><button className="button small" disabled={running} onClick={() => upload.current?.click()}>{t('Nhập workflow', 'Import workflow', 'ワークフローを読み込む')}</button><button className="button small" disabled={!steps.length || running} onClick={() => downloadBlob(new Blob([JSON.stringify({version: 1, steps}, null, 2)], {type: 'application/json'}), 'workflow.json')}><Download size={15}/>{t('Xuất workflow', 'Export workflow', 'ワークフローを出力')}</button></div>
      <input ref={upload} className="sr-only" type="file" accept=".json,application/json" tabIndex={-1} aria-label={t('Tệp workflow', 'Workflow file', 'ワークフローファイル')} onChange={async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        setError('');
        try {
          if (file.size > 16384) throw new Error(t('Tệp workflow quá lớn.', 'Workflow file is too large.', 'ファイルが大きすぎます。'));
          const imported = importPipeline(await file.text());
          if (imported.some((id: number) => !choices.some(tool => tool.id === id))) throw new Error(t('Workflow chứa công cụ chưa có sẵn.', 'Workflow includes an unavailable tool.', '利用できないツールが含まれています。'));
          setSteps(imported);
        } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); }
      }} />
    </div>
    <div className="editor-grid">
      <section className="editor-panel"><div className="panel-head"><label htmlFor="pipeline-in">{t('Đầu vào', 'Input', '入力')}</label></div><textarea id="pipeline-in" value={input} maxLength={262144} onChange={event => setInput(event.target.value)} /><div className="panel-bottom"><button className="button primary" onClick={() => void run()} disabled={running || !steps.length}><Play size={16}/>{t('Chạy pipeline', 'Run pipeline', '実行')}</button>{running && <button className="button" onClick={() => controller.current?.abort()}>{t('Hủy', 'Cancel', 'キャンセル')}</button>}</div></section>
      <section className="editor-panel"><div className="panel-head"><label htmlFor="pipeline-out">{t('Kết quả', 'Output', '結果')}</label></div><textarea id="pipeline-out" readOnly value={output} /></section>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
  </section>;
}
