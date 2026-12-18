import data from './generated.json';

export const locales = ['vi', 'en', 'ja'] as const;
export type Locale = typeof locales[number];
export type Label = Record<Locale, string>;
export const isLocale = (locale: string): locale is Locale => locales.some(item => item === locale);
export const pick = (locale: Locale, vi: string, en: string, ja: string) => ({vi, en, ja})[locale];
export const catalog = data.ready;
export type Tool = typeof catalog[number];
export const getTool = (slug: string) => catalog.find(item => item.slug === slug);
export const categories: { id: number; label: Label; icon: string }[] = [
  { id: 1, label: { vi: 'JSON', en: 'JSON', ja: 'JSON' }, icon: 'braces' },
  { id: 2, label: { vi: 'SQL & Cơ sở dữ liệu', en: 'SQL & Database', ja: 'SQL・データベース' }, icon: 'database' },
  { id: 3, label: { vi: 'Excel & CSV', en: 'Excel & CSV', ja: 'Excel・CSV' }, icon: 'sheet' },
  { id: 4, label: { vi: 'Văn bản', en: 'Text', ja: 'テキスト' }, icon: 'text' },
  { id: 5, label: { vi: 'Mã hóa & Giải mã', en: 'Encode & Decode', ja: 'エンコード・デコード' }, icon: 'binary' },
  { id: 6, label: { vi: 'Trình tạo', en: 'Generators', ja: 'ジェネレーター' }, icon: 'sparkles' },
  { id: 7, label: { vi: 'Ngày & Giờ', en: 'Date & Time', ja: '日時' }, icon: 'clock' },
  { id: 8, label: { vi: 'IT tiếng Nhật', en: 'Japanese IT', ja: '日本語IT' }, icon: 'languages' },
  { id: 9, label: { vi: 'QA & Kiểm thử', en: 'QA & Testing', ja: 'QA・テスト' }, icon: 'test' },
  { id: 10, label: { vi: 'API & Mạng', en: 'API & Network', ja: 'API・ネットワーク' }, icon: 'network' },
  { id: 11, label: { vi: 'Lập trình', en: 'Programming', ja: 'プログラミング' }, icon: 'code' },
  { id: 12, label: { vi: 'DevOps', en: 'DevOps', ja: 'DevOps' }, icon: 'terminal' },
  { id: 13, label: { vi: 'Ảnh & Thiết kế', en: 'Image & Design', ja: '画像・デザイン' }, icon: 'image' },
  { id: 14, label: { vi: 'Sơ đồ & Tài liệu', en: 'Diagrams & Docs', ja: '図表・ドキュメント' }, icon: 'diagram' },
  { id: 15, label: { vi: 'PDF & Tệp', en: 'PDF & Files', ja: 'PDF・ファイル' }, icon: 'file' },
];
export const popularIds = [1, 16, 76, 56, 91, 122, 7, 106, 104, 130, 141, 211, 171];
export const toolHref = (locale: Locale, tool: Tool) => '/' + locale + '/tools/' + tool.slug + '/';

export function describe(locale: Locale, tool: Tool) {
  const descriptions: Record<number, Label> = {
    1: { vi: 'Định dạng JSON với thụt lề rõ ràng và kiểm tra cú pháp.', en: 'Indent JSON for readability and surface syntax errors.', ja: 'JSONを読みやすく整形し、構文エラーを表示します。' },
    56: { vi: 'So sánh hai đoạn văn bản và tìm các dòng thay đổi.', en: 'Compare two texts and find changed lines.', ja: '2つのテキストを比較し、変更行を確認します。' },
    76: { vi: 'Chuyển văn bản UTF-8 sang Base64 ngay trên thiết bị.', en: 'Convert UTF-8 text to Base64 locally.', ja: 'UTF-8テキストを端末上でBase64に変換します。' },
    91: { vi: 'Tạo mã định danh UUID để dùng trong ứng dụng hoặc kiểm thử.', en: 'Generate UUIDs for applications and tests.', ja: 'アプリやテストで使うUUIDを生成します。' },
    122: { vi: 'Chuyển Hiragana và Katakana sang chữ Latinh.', en: 'Romanize Hiragana and Katakana.', ja: 'ひらがなとカタカナをローマ字に変換します。' },
    141: { vi: 'Tạo các giá trị tại và quanh biên để kiểm thử.', en: 'Generate values at and around numeric boundaries.', ja: '数値の境界とその前後のテスト値を生成します。' },
  };
  return descriptions[tool.id]?.[locale] ?? pick(locale, tool.vi + ' trực tiếp trên trình duyệt.', 'Run ' + tool.en + ' directly in your browser.', 'ブラウザーで' + tool.ja + 'を実行できます。');
}

function normalize(input: string) {
  return input.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
}
export function searchTools(query: string, locale: Locale) {
  const key = normalize(query.trim());
  if (!key) return catalog;
  function score(hay: string) {
    if (hay === key) return 0;
    if (hay.startsWith(key)) return 1;
    if (hay.includes(key)) return 2;
    if (key.length < 3) return Infinity;
    let offset = 0;
    for (const letter of key) {
      const position = hay.indexOf(letter, offset);
      if (position < 0) return Infinity;
      offset = position + 1;
    }
    return 10 + offset;
  }
  return catalog.map(tool => ({ tool, rank: Math.min(score(normalize(tool[locale])), score(normalize(tool.en)), score(normalize(tool.slug)), score(normalize(tool.ja))) }))
    .filter(x => Number.isFinite(x.rank)).sort((a, b) => a.rank - b.rank || a.tool.id - b.tool.id).map(x => x.tool);
}
