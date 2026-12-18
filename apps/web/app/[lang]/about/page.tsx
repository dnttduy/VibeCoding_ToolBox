import { RecentPreference, Shell } from '../../../components/shell';
import { pick } from '../../../lib/content';
import { getLocale } from '../../../lib/pages';

export default async function Page({params}: { params: Promise<{lang: string}> }) {
  const locale = await getLocale(params);
  return <Shell locale={locale}><section className="interior page-heading">
    <h1>{pick(locale, 'Về DevToolBox', 'About DevToolBox', 'DevToolBoxについて')}</h1>
    <p>{pick(locale, 'DevToolBox tập hợp các công cụ xử lý dữ liệu của lập trình viên và người làm kiểm thử.', 'DevToolBox brings together data tools for developers and testers.', 'DevToolBoxは開発者とテスター向けのデータ処理ツールをまとめたものです。')}</p>
    <h2>{pick(locale, 'Quyền riêng tư', 'Privacy', 'プライバシー')}</h2>
    <p>{pick(locale, 'Công cụ lõi xử lý nội dung trong trình duyệt. Tuỳ chọn giao diện, ID yêu thích và ID công cụ chạy gần đây được lưu trên thiết bị. Dọn dữ liệu trang web trong trình duyệt để xoá các mục này.', 'Core tools process content in the browser. Theme, favorite IDs and recently run tool IDs are stored on your device. Clear browser site data to remove them.', 'コアツールはブラウザーで処理します。テーマ、お気に入りと最近実行したツールのIDを端末に保存します。ブラウザーのサイトデータを消去すると削除できます。')}</p>
    <RecentPreference locale={locale}/><h2>{pick(locale, 'Sử dụng ngoại tuyến', 'Offline use', 'オフライン利用')}</h2>
    <p>{pick(locale, 'Sau khi cache sẵn sàng, mở và chạy công cụ một lần khi có mạng để chuẩn bị sử dụng lại ngoại tuyến.', 'Once the cache is ready, open and run tools online before using them again offline.', 'キャッシュの準備後、オンラインでツールを開いて実行すると、後でオフラインでも利用できます。')}</p>
  </section></Shell>;
}
