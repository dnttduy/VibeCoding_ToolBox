'use client';

import { ArrowRight, Braces, Clock3, LayoutGrid, ShieldCheck, Sparkles, Star, Terminal, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { catalog, categories, pick, popularIds, searchTools, type Locale } from '../lib/content';
import { CategoryIcon, ToolCard, useIds } from './shell';

export function Home({ locale }: { locale: Locale }) {
  const t = (vi: string, en: string, ja: string) => pick(locale, vi, en, ja);
  const url = '/' + locale + '/catalog/';
  const popular = popularIds.flatMap(id => catalog.find(tool => tool.id === id) ?? []).slice(0, 6);
  const recent = useIds('recent').flatMap(id => catalog.find(tool => tool.id === id) ?? []).slice(0, 3);
  return <>
    <section className="hero">
      <div className="hero-copy">
        <div className="hero-kicker"><Terminal size={15} /> {t('Bộ công cụ cho developer', 'The developer toolkit', '開発者向けツールセット')}</div>
        <h1>{t('Công cụ IT,', 'Developer tools,', '開発ツールを、')}<br /><em>{t('ở cùng một nơi.', 'all in one place.', 'ひとつの場所に。')}</em></h1>
        <p>{t('Định dạng JSON, tạo dữ liệu kiểm thử, xử lý văn bản và làm việc với tiếng Nhật ngay trên trình duyệt.', 'Format JSON, generate test data, transform text, and work in Japanese, right in your browser.', 'JSON整形、テストデータ生成、テキスト処理、日本語の変換をブラウザーで。')}</p>
        <a className="button primary" href={url}>{t('Khám phá công cụ', 'Explore tools', 'ツールを探す')} <ArrowRight size={17} /></a>
      </div>
      <div className="hero-visual" aria-hidden="true">
        <div className="hero-lines" />
        <div className="hero-terminal">
          <div className="terminal-bar"><i/><i/><i/><span>formatter.json</span><Braces size={16}/></div>
          <div className="terminal-code"><div><span>1</span>{'{'}</div><div><span>2</span>  <b>"tool"</b>: <strong>"JSON Formatter"</strong>,</div><div><span>3</span>  <b>"mode"</b>: <strong>"local"</strong>,</div><div><span>4</span>  <b>"ready"</b>: <mark>true</mark></div><div><span>5</span>{'}'}</div></div>
        </div>
        <span className="hero-chip"><ShieldCheck size={16} /> {t('Xử lý cục bộ', 'Local processing', 'ローカル処理')}</span>
      </div>
    </section>
    {recent.length > 0 && <section className="section"><div className="section-title"><Clock3 size={21}/><h2>{t('Dùng gần đây', 'Recently used', '最近使ったツール')}</h2></div><div className="tool-grid">{recent.map(tool => <ToolCard key={tool.id} tool={tool} locale={locale} />)}</div></section>}
    <section className="section"><div className="section-head"><div className="section-title"><Zap size={21}/><h2>{t('Công cụ nổi bật', 'Featured tools', 'おすすめツール')}</h2></div><a className="text-link" href={url}>{t('Xem tất cả', 'View all', 'すべて表示')} <ArrowRight size={16} /></a></div><div className="tool-grid">{popular.map(tool => <ToolCard key={tool.id} tool={tool} locale={locale} />)}</div></section>
    <section className="section"><div className="section-title"><LayoutGrid size={21}/><h2>{t('Khám phá theo danh mục', 'Browse categories', 'カテゴリーから探す')}</h2></div><div className="category-grid">{categories.map(category => ({ ...category, count: catalog.filter(tool => tool.category === category.id).length })).filter(category => category.count > 0).map(category => <a key={category.id} className="category-card" href={url + '?group=' + category.id}><span className={'tool-glyph tone-' + ((category.id - 1) % 6)}><CategoryIcon id={category.id} /></span><span><strong>{category.label[locale]}</strong><small>{category.count} {t('công cụ', 'tools', '件')}</small></span><ArrowRight size={16}/></a>)}</div></section>
  </>;
}

export function Discover({ locale, favorites = false }: { locale: Locale; favorites?: boolean }) {
  const t = (vi: string, en: string, ja: string) => pick(locale, vi, en, ja);
  const saved = useIds('favorites');
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState(0);
  useEffect(() => {
    const value = Number(new URLSearchParams(window.location.search).get('group'));
    if (categories.some(item => item.id === value)) setGroup(value);
  }, []);
  const results = searchTools(query, locale).filter(tool => (!favorites || saved.includes(tool.id)) && (!group || group === tool.category));
  return <section className="interior">
    <div className="page-heading"><div className="section-title">{favorites ? <Star size={24} /> : <Sparkles size={24} />}<h1>{favorites ? t('Yêu thích', 'Favorites', 'お気に入り') : t('Tất cả công cụ', 'All tools', 'すべてのツール')}</h1></div></div>
    {!favorites && <div className="filter-bar"><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t('Tìm tên công cụ…', 'Find a tool…', 'ツールを検索…')} aria-label={t('Tìm tên công cụ', 'Find a tool', 'ツール名')} /><select value={group} onChange={event => setGroup(Number(event.target.value))} aria-label={t('Danh mục', 'Category', 'カテゴリー')}><option value={0}>{t('Mọi danh mục', 'All categories', '全カテゴリー')}</option>{categories.filter(category => catalog.some(tool => tool.category === category.id)).map(category => <option key={category.id} value={category.id}>{category.label[locale]}</option>)}</select></div>}
    {results.length > 0 ? <div className="tool-grid">{results.map(tool => <ToolCard key={tool.id} tool={tool} locale={locale} />)}</div> : <p className="empty">{favorites ? t('Bấm ngôi sao trên một công cụ để lưu vào đây.', 'Use the star on a tool to save it here.', 'ツールの星を押すとここに保存されます。') : t('Không tìm thấy công cụ phù hợp.', 'No matching tools found.', '該当するツールがありません。')}</p>}
  </section>;
}
