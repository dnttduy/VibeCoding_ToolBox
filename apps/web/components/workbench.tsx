'use client';

import { ArrowDownUp, ArrowRight, Check, ChevronRight, Clipboard, Download, FileUp, Play, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { catalog, categories, describe, pick, type Locale, type Tool } from '../lib/content';
import { getDescriptor, textLabel, type Descriptor } from '../lib/runtime';
import { CategoryIcon, FavoriteButton, recordRecent, ToolCard } from './shell';

const maxText = 1024 * 1024;
const maxFile = 8 * 1024 * 1024;

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export function Workbench({ locale, tool }: { locale: Locale; tool: Tool }) {
  const t = (vi: string, en: string, ja: string) => pick(locale, vi, en, ja);
  const [descriptor, setDescriptor] = useState<Descriptor>();
  const [input, setInput] = useState('');
  const [secondary, setSecondary] = useState('');
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [options, setOptions] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    getDescriptor(tool).then(value => {
      if (!active) return;
      setDescriptor(value);
      setOptions(Object.fromEntries((value.options ?? []).map(option => [option.key, option.values[0]])));
    }).catch(() => { if (active) setError(pick(locale, 'Không tải được công cụ.', 'Could not load the tool.', 'ツールを読み込めませんでした。')); });
    return () => { active = false; };
  }, [locale, tool]);

  function clear() {
    setInput('');
    setSecondary('');
    setOutput(null);
    setFiles([]);
    setError('');
    if (fileInput.current) fileInput.current.value = '';
  }

  async function run() {
    if (!descriptor || running) return;
    setCopied(false);
    setError('');
    setOutput(null);
    setRunning(true);
    try {
      let result;
      if (descriptor.fileMode) {
        if (files.length !== (descriptor.fileMode === 'pair' ? 2 : 1) || !descriptor.runFiles) throw new Error(t('Hãy chọn đủ số tệp.', 'Select the required files.', '必要なファイルを選択してください。'));
        result = await descriptor.runFiles(files, options);
      } else {
        const encoder = new TextEncoder();
        if (encoder.encode(input).length > maxText || encoder.encode(secondary).length > maxText) throw new Error(t('Văn bản vượt quá 1 MiB.', 'Text exceeds 1 MiB.', 'テキストが1 MiBを超えています。'));
        result = await descriptor.run(input, secondary, options, locale);
      }
      setOutput(result);
      recordRecent(tool.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('Xử lý thất bại.', 'Processing failed.', '処理に失敗しました。'));
    } finally { setRunning(false); }
  }

  async function importFiles(list: File[]) {
    setError('');
    if (list.some(file => file.size > (descriptor?.fileMode ? maxFile : maxText))) {
      setError(descriptor?.fileMode ? t('Mỗi tệp tối đa 8 MiB.', 'Maximum 8 MiB per file.', '1ファイル最大8 MiBです。') : t('Tệp văn bản tối đa 1 MiB.', 'Text file limit is 1 MiB.', 'テキストファイルは最大1 MiBです。'));
      return;
    }
    if (descriptor?.fileMode) { setFiles(list); return; }
    if (list.length === 1) {
      try { setInput(await list[0].text()); }
      catch { setError(t('Không đọc được tệp.', 'Could not read the file.', 'ファイルを読み込めませんでした。')); }
    } else if (list.length > 1) {
      setError(t('Chỉ chọn một tệp văn bản.', 'Select one text file.', 'テキストファイルを1つ選択してください。'));
    }
  }

  async function copy() {
    if (output === null) return;
    try { await navigator.clipboard.writeText(output); setCopied(true); }
    catch { setError(t('Hãy chọn và sao chép kết quả thủ công.', 'Select and copy the result manually.', '結果を選択して手動でコピーしてください。')); }
  }

  const category = categories.find(item => item.id === tool.category);
  const related = catalog.filter(item => item.category === tool.category && item.id !== tool.id).slice(0, 3);
  return <article className="interior workbench">
    <nav className="breadcrumbs" aria-label={t('Đường dẫn', 'Breadcrumb', 'パンくずリスト')}><a href={'/' + locale + '/'}>{t('Trang chủ', 'Home', 'ホーム')}</a><ChevronRight size={15}/><a href={'/' + locale + '/catalog/?group=' + tool.category}>{category?.label[locale]}</a><ChevronRight size={15}/><span>{tool[locale]}</span></nav>
    <div className="workbench-heading">
      <div className={'tool-glyph large tone-' + ((tool.category - 1) % 6)}><CategoryIcon id={tool.category} size={26}/></div>
      <div><h1>{tool[locale]}</h1><p>{describe(locale, tool)}</p></div><FavoriteButton locale={locale} tool={tool} />
    </div>
    <div className="local-message"><ShieldCheck size={17} /> {t('Dữ liệu được xử lý trên thiết bị của bạn.', 'Your data is processed on your device.', 'データは端末上で処理されます。')}</div>
    {!descriptor && !error && <p role="status">{t('Đang tải công cụ…', 'Loading tool…', 'ツールを読み込み中…')}</p>}
    <div className="editor-grid" onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); void run(); } }}>
      <section className="editor-panel" onDragOver={event => {event.preventDefault();}} onDrop={event => {event.preventDefault(); if (descriptor && !running) void importFiles([...event.dataTransfer.files]);}}>
        <div className="panel-head"><h2>{t('Đầu vào', 'Input', '入力')}</h2><div className="panel-actions">
          <button className="icon-button" disabled={running || !descriptor} onClick={() => fileInput.current?.click()} title={t('Chọn tệp', 'Choose file', 'ファイルを選択')} aria-label={t('Chọn tệp', 'Choose file', 'ファイルを選択')}><FileUp size={18}/></button>
          {descriptor?.example !== undefined && !descriptor.fileMode && <button className="button small" disabled={running} onClick={() => { setInput(descriptor.example ?? ''); setSecondary(descriptor.secondaryExample ?? ''); setError(''); }}>{t('Ví dụ', 'Example', '例')}</button>}
          <button className="icon-button" disabled={running} onClick={clear} title={t('Xóa', 'Clear', 'クリア')} aria-label={t('Xóa', 'Clear', 'クリア')}><Trash2 size={17}/></button>
        </div></div>
        <input className="sr-only" tabIndex={-1} ref={fileInput} type="file" accept={descriptor?.accept} multiple={descriptor?.fileMode === 'pair'} aria-label={t('Nhập tệp', 'Import file', 'ファイルを読み込む')} onChange={(event: ChangeEvent<HTMLInputElement>) => {
          if (event.target.files) void importFiles([...event.target.files]);
          event.target.value = '';
        }} />
        {descriptor?.fileMode ? <div className="drop-area"><FileUp size={30}/><button className="button" onClick={() => fileInput.current?.click()}>{t('Chọn tệp hoặc kéo vào đây', 'Choose or drop files here', 'ファイルを選択またはドロップ')}</button>{files.map((file, index) => <span key={index}>{file.name}</span>)}</div> : <>
          <label className={descriptor?.inputLabel ? 'input-caption' : 'sr-only'} htmlFor="tool-input">{textLabel(descriptor?.inputLabel, locale, t('Văn bản đầu vào', 'Input text', '入力テキスト'))}</label>
          <textarea id="tool-input" value={input} spellCheck={false} maxLength={maxText} onChange={event => setInput(event.target.value)} placeholder={t('Nhập hoặc dán văn bản…', 'Enter or paste text…', 'テキストを入力または貼り付け…')} />
          {descriptor?.secondaryLabel && <><label className="input-caption" htmlFor="tool-secondary">{textLabel(descriptor.secondaryLabel, locale)}</label><textarea id="tool-secondary" className="secondary" value={secondary} spellCheck={false} maxLength={maxText} onChange={event => setSecondary(event.target.value)} /></>}
        </>}
        {!!descriptor?.options?.length && <div className="tool-options">{descriptor.options.map(option => <label key={option.key}>{textLabel(option.label, locale)}<select value={options[option.key] ?? ''} onChange={event => setOptions({...options, [option.key]: event.target.value})}>{option.values.map(value => <option key={value}>{value}</option>)}</select></label>)}</div>}
        <div className="panel-bottom"><button className="button primary" onClick={() => void run()} disabled={!descriptor || running}><Play size={16} />{running ? t('Đang chạy…', 'Running…', '実行中…') : t('Chạy công cụ', 'Run tool', '実行')}</button><kbd>Ctrl + Enter</kbd></div>
      </section>
      <section className="editor-panel">
        <div className="panel-head"><h2>{t('Kết quả', 'Output', '結果')}</h2><div className="panel-actions">
          <button className="icon-button" disabled={output === null} aria-label={t('Sao chép kết quả', 'Copy output', '結果をコピー')} title={t('Sao chép kết quả', 'Copy output', '結果をコピー')} onClick={() => void copy()}>{copied ? <Check size={18} /> : <Clipboard size={18} />}</button>
          <button className="icon-button" disabled={output === null} aria-label={t('Tải kết quả', 'Download output', '結果をダウンロード')} title={t('Tải kết quả', 'Download output', '結果をダウンロード')} onClick={() => {
            if (output === null) return;
            try { downloadBlob(descriptor?.download?.(output) ?? new Blob([output], {type: 'text/plain;charset=utf-8'}), tool.slug + '.' + (descriptor?.extension ?? 'txt')); }
            catch { setError(t('Không thể xuất tệp.', 'Could not export the file.', 'ファイルを出力できません。')); }
          }}><Download size={18}/></button>
          {descriptor?.secondaryLabel && !descriptor.fileMode && <button className="icon-button" title={t('Đổi hai đầu vào', 'Swap inputs', '入力を入れ替え')} aria-label={t('Đổi hai đầu vào', 'Swap inputs', '入力を入れ替え')} onClick={() => { setInput(secondary); setSecondary(input); }}><ArrowDownUp size={18}/></button>}
        </div></div>
        <textarea className="output" readOnly aria-label={t('Kết quả', 'Output', '結果')} value={output ?? ''} placeholder={t('Kết quả sẽ xuất hiện ở đây.', 'Output will appear here.', 'ここに結果が表示されます。')} />
        <p className="sr-only" role="status">{copied ? t('Đã sao chép.', 'Copied.', 'コピーしました。') : output !== null ? t('Đã có kết quả.', 'Output ready.', '結果が用意できました。') : ''}</p>
        <div className="panel-bottom"><button className="button small" disabled={running} onClick={() => { clear(); if (descriptor) setOptions(Object.fromEntries((descriptor.options ?? []).map(option => [option.key, option.values[0]]))); }}><RotateCcw size={14} />{t('Đặt lại', 'Reset', 'リセット')}</button></div>
      </section>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    <section className="section"><div className="section-title"><h2>{t('Cách dùng', 'How to use', '使い方')}</h2></div><p>{textLabel(descriptor?.guide, locale, descriptor?.fileMode ? t('Chọn tệp, chạy công cụ và tải kết quả khi cần.', 'Select files, run the tool, and download the result if needed.', 'ファイルを選択して実行し、必要に応じて結果をダウンロードします。') : t('Nhập dữ liệu hoặc nạp ví dụ, điều chỉnh tùy chọn nếu có, rồi chạy công cụ.', 'Enter data or load the example, adjust options if shown, and run the tool.', 'データまたは例を入力し、必要に応じて設定を変更して実行します。'))}</p></section>
    {related.length > 0 && <section className="section"><div className="section-title"><ArrowRight size={20}/><h2>{t('Công cụ liên quan', 'Related tools', '関連ツール')}</h2></div><div className="tool-grid">{related.map(item => <ToolCard key={item.id} tool={item} locale={locale}/>)}</div></section>}
  </article>;
}
