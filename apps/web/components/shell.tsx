'use client';

import { ArrowRight, Binary, Braces, Cable, ChevronDown, Clock3, Code2, Command, Database, FileText, FlaskConical, FolderTree, GitBranch, Globe2, House, Image, Keyboard, Languages, LayoutGrid, Menu, Moon, Search, Sheet, ShieldCheck, Sparkles, Star, Sun, Terminal, TerminalSquare, Text, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { catalog, categories, describe, locales, pick, searchTools, toolHref, type Locale, type Tool } from '../lib/content';

const glyphs = { braces: Braces, database: Database, sheet: Sheet, text: Text, binary: Binary, sparkles: Sparkles, clock: Clock3, languages: Languages, test: FlaskConical, network: Cable, code: Code2, terminal: Terminal, image: Image, diagram: GitBranch, file: FileText };

export function CategoryIcon({ id, size = 19 }: { id: number; size?: number }) {
  const category = categories.find(item => item.id === id);
  const Icon = glyphs[category?.icon as keyof typeof glyphs] ?? FolderTree;
  return <Icon size={size} aria-hidden="true" />;
}

export function useIds(key: 'favorites' | 'recent') {
  const [ids, setIds] = useState<number[]>([]);
  useEffect(() => {
    function read() {
      try {
        const value: unknown = JSON.parse(localStorage.getItem('dtb-' + key) ?? '[]');
        setIds(Array.isArray(value) ? value.filter(x => Number.isSafeInteger(x)) : []);
      } catch { setIds([]); }
    }
    read();
    window.addEventListener('storage', read);
    window.addEventListener('dtb-storage', read);
    return () => {
      window.removeEventListener('storage', read);
      window.removeEventListener('dtb-storage', read);
    };
  }, [key]);
  return ids;
}

function updateIds(key: 'favorites' | 'recent', change: (ids: number[]) => number[]) {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem('dtb-' + key) ?? '[]');
    const ids = Array.isArray(parsed) ? parsed.filter(x => Number.isSafeInteger(x)) : [];
    localStorage.setItem('dtb-' + key, JSON.stringify(change(ids)));
    window.dispatchEvent(new Event('dtb-storage'));
  } catch { /* Tool execution remains available with storage disabled. */ }
}

export function recordRecent(id: number) {
  try {
    if (localStorage.getItem('dtb-remember-recent') === 'yes') {
      updateIds('recent', ids => [id, ...ids.filter(x => x !== id)].slice(0, 25));
    }
  } catch { /* Recent history is optional. */ }
}
export function FavoriteButton({ tool, locale }: { tool: Tool; locale: Locale }) {
  const active = useIds('favorites').includes(tool.id);
  const label = active ? pick(locale, 'Bỏ yêu thích', 'Remove favorite', 'お気に入りを解除') : pick(locale, 'Thêm vào yêu thích', 'Add favorite', 'お気に入りに追加');
  return <button type="button" className={'icon-button favorite' + (active ? ' active' : '')} aria-pressed={active} aria-label={label + ' · ' + tool[locale]} title={label} onClick={() => updateIds('favorites', ids => ids.includes(tool.id) ? ids.filter(x => x !== tool.id) : [...ids, tool.id])}><Star size={18} fill={active ? 'currentColor' : 'none'} /></button>;
}

export function ToolCard({ tool, locale }: { tool: Tool; locale: Locale }) {
  return <article className="tool-card">
    <div className={'tool-glyph tone-' + ((tool.category - 1) % 6)}><CategoryIcon id={tool.category} /></div>
    <FavoriteButton tool={tool} locale={locale} />
    <a className="tool-card-link" href={toolHref(locale, tool)}><h3>{tool[locale]}</h3><ArrowRight className="card-arrow" size={17} aria-hidden="true" /></a>
    <p>{describe(locale, tool)}</p>
  </article>;
}

export function Shell({ locale, children }: { locale: Locale; children: ReactNode }) {
  const path = usePathname();
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const [theme, setTheme] = useState('system');
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const items = searchTools(query, locale).slice(0, 8);
  const favoriteIds = useIds('favorites');
  const base = '/' + locale + '/';
  const translate = (vi: string, en: string, ja: string) => pick(locale, vi, en, ja);

  function openSearch() {
    setQuery('');
    setSelected(0);
    if (!dialog.current?.open) dialog.current?.showModal();
    input.current?.focus();
  }

  useEffect(() => {
    function keypress(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
      }
    }
    document.addEventListener('keydown', keypress);
    try {
      const saved = localStorage.getItem('dtb-theme');
      if (saved === 'dark' || saved === 'light' || saved === 'system') {
        setTheme(saved);
        document.documentElement.dataset.theme = saved;
      }
    } catch { /* system theme stays available */ }
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    return () => document.removeEventListener('keydown', keypress);
  }, []);

  function changeTheme() {
    const next = { system: 'light', light: 'dark', dark: 'system' }[theme] ?? 'system';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('dtb-theme', next); } catch { /* session theme only */ }
  }

  const nav = [
    { href: base, title: translate('Tổng quan', 'Overview', '概要'), icon: House },
    { href: base + 'catalog/', title: translate('Tất cả công cụ', 'All tools', 'すべてのツール'), icon: LayoutGrid },
    { href: base + 'favorites/', title: translate('Yêu thích', 'Favorites', 'お気に入り'), icon: Star },
    { href: base + 'pipeline/', title: 'Pipeline', icon: GitBranch },
  ];
  const themeLabel = translate('Giao diện', 'Theme', 'テーマ');

  return <>
    <a className="skip" href="#main">{translate('Đến nội dung', 'Skip to content', 'コンテンツへ移動')}</a>
    <header className="topbar">
      <button className="icon-button menu-button" aria-label={translate('Danh mục', 'Navigation', 'メニュー')} aria-expanded={mobile} onClick={() => setMobile(!mobile)}><Menu size={22} /></button>
      <a href={base} className="brand"><span className="brand-mark"><Terminal size={20} /></span><span>DevTool<span className="brand-accent">Box</span></span></a>
      <button className="search-box" onClick={openSearch}><Search size={17} /><span>{translate('Tìm kiếm công cụ…', 'Search tools…', 'ツールを検索…')}</span><kbd><Command size={12} /> K</kbd></button>
      <div className="top-actions">
        <label className="language"><Globe2 size={17} /><span className="sr-only">{translate('Ngôn ngữ', 'Language', '言語')}</span><select value={locale} onChange={event => {
          const next = event.target.value;
          if (locales.some(item => item === next)) window.location.assign(path.replace(/^\/(vi|en|ja)(?=\/|$)/, '/' + next) + window.location.search);
        }}><option value="vi">VI</option><option value="en">EN</option><option value="ja">JA</option></select><ChevronDown size={12} /></label>
        <button className="icon-button theme-button" onClick={changeTheme} title={themeLabel + ' · ' + theme} aria-label={themeLabel + ' · ' + theme}>{theme === 'dark' ? <Moon size={19} /> : <Sun size={19} />}</button>
      </div>
    </header>
    {mobile && <button className="sidebar-overlay" aria-label={translate('Đóng danh mục', 'Close navigation', 'メニューを閉じる')} onClick={() => setMobile(false)} />}
    <aside className={'sidebar' + (mobile ? ' show' : '')}>
      <nav aria-label={translate('Điều hướng chính', 'Main navigation', 'メインナビゲーション')}>
        <p className="nav-label">DevToolBox</p>
        {nav.map(({ href, title, icon: Icon }) => <a key={href} className={path === href ? 'nav-link current' : 'nav-link'} aria-current={path === href ? 'page' : undefined} href={href}><Icon size={18} />{title}{href.endsWith('/favorites/') && favoriteIds.length > 0 && <span className="nav-count">{favoriteIds.length}</span>}</a>)}
        <p className="nav-label nav-categories">{translate('Danh mục', 'Categories', 'カテゴリー')}</p>
        {categories.filter(c => catalog.some(t => t.category === c.id)).map(category => <a className="nav-link" href={base + 'catalog/?group=' + category.id} key={category.id}><CategoryIcon id={category.id} size={17} />{category.label[locale]}</a>)}
      </nav>
      <a className="nav-link sidebar-about" href={base + 'about/'}><ShieldCheck size={18} />{translate('Về DevToolBox', 'About DevToolBox', 'DevToolBoxについて')}</a>
    </aside>
    <main className="main-area" id="main">{children}<footer className="footer"><span><TerminalSquare size={15} /> DevToolBox</span><a href={base + 'about/'}>{translate('Giới thiệu & quyền riêng tư', 'About & privacy', '概要・プライバシー')}</a></footer></main>
    <dialog ref={dialog} className="search-dialog" aria-label={translate('Tìm kiếm công cụ', 'Search tools', 'ツール検索')} onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div className="dialog-body">
        <div className="dialog-input"><Search size={22} /><input ref={input} value={query} onChange={event => {setQuery(event.target.value); setSelected(0);}} placeholder={translate('Nhập tên công cụ…', 'Type a tool name…', 'ツール名を入力…')} aria-label={translate('Tên công cụ', 'Tool name', 'ツール名')} onKeyDown={event => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setSelected(Math.max(0, Math.min(items.length - 1, selected + (event.key === 'ArrowDown' ? 1 : -1))));
          }
          if (event.key === 'Enter' && items[selected]) window.location.assign(toolHref(locale, items[selected]));
        }} /><button className="icon-button" onClick={() => dialog.current?.close()} aria-label={translate('Đóng', 'Close', '閉じる')}><X size={20} /></button></div>
        <ul className="dialog-results">{items.map((tool, index) => <li key={tool.id}><a className={index === selected ? 'selected' : ''} href={toolHref(locale, tool)}><CategoryIcon id={tool.category} />{tool[locale]}<ArrowRight size={16} /></a></li>)}</ul>
        {items.length === 0 && <p className="dialog-empty">{translate('Không tìm thấy công cụ.', 'No tools found.', 'ツールが見つかりません。')}</p>}
        <div className="dialog-footer"><Keyboard size={16} /> ↑ ↓ {translate('để chọn', 'to select', 'で選択')} · Enter {translate('để mở', 'to open', 'で開く')}</div>
      </div>
    </dialog>
  </>;
}

export function RecentPreference({ locale }: { locale: Locale }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    try { setEnabled(localStorage.getItem('dtb-remember-recent') === 'yes'); } catch { /* Optional preference. */ }
  }, []);
  return <label className="local-message"><input type="checkbox" checked={enabled} onChange={event => {
    const next = event.target.checked;
    try {
      localStorage.setItem('dtb-remember-recent', next ? 'yes' : 'no');
      if (!next) updateIds('recent', () => []);
      setEnabled(next);
    } catch { /* Keep the stored preference unchanged on failure. */ }
  }}/>
  {pick(locale, 'Lưu ID công cụ dùng gần đây trên thiết bị', 'Remember recently used tool IDs on this device', '最近使ったツールのIDを端末に保存')}</label>;
}
