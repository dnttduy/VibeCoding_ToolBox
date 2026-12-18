const label = (en, vi, ja) => ({ en, vi, ja })
const describe = (id, en, vi, ja, example, run, details = {}) =>
  ({ id, en, vi, ja, example, run, ...details })
const select = (key, labels, values) => ({ key, label: labels, values })
const dayMs = 86_400_000
const pad = (value, length = 2) => String(value).padStart(length, '0')
const dateLabel = (date) => date.toISOString().slice(0, 10)
const utcDate = (input) => {
  const value = input.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Expected YYYY-MM-DD.')
  const date = new Date(value + 'T00:00:00Z')
  if (!Number.isFinite(date.getTime()) || dateLabel(date) !== value) throw new Error('Invalid calendar date.')
  return date
}
const instant = (input) => {
  const value = input.trim()
  const parts = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/i.exec(value)
  if (!parts) throw new Error('Use an ISO 8601 timestamp with Z or an explicit UTC offset.')
  utcDate(parts[1])
  if (Number(parts[2]) > 23 || Number(parts[3]) > 59 || Number(parts[4] || 0) > 59) {
    throw new Error('Invalid clock time.')
  }
  const date = new Date(value)
  if (!Number.isFinite(date.getTime()) || date.toISOString().length !== 24) {
    throw new Error('Timestamp is outside the supported range.')
  }
  return date
}
const clock = (value) => {
  const fields = /^(\d{2}):(\d{2})$/.exec(value.trim())
  if (!fields || Number(fields[1]) > 23 || Number(fields[2]) > 59) throw new Error('Expected HH:mm, 00:00–23:59.')
  return Number(fields[1]) * 60 + Number(fields[2])
}
const minutes = (value) => {
  const sign = value < 0 ? '-' : ''
  const absolute = Math.abs(value)
  return sign + pad(Math.floor(absolute / 60)) + ':' + pad(absolute % 60)
}
const scheduleDuration = (input) => {
  const fields = input.trim().split(/\s*,\s*/)
  if (fields.length < 2 || fields.length > 3) throw new Error('Expected start, end, break minutes.')
  const duration = (clock(fields[1]) - clock(fields[0]) + 1440) % 1440
  const breakText = fields[2] || '0'
  if (!/^\d{1,4}$/.test(breakText) || Number(breakText) > duration) throw new Error('Break exceeds duration or is invalid.')
  return duration - Number(breakText)
}
const dateEnd = { secondaryLabel: label('End (YYYY-MM-DD)', 'Ngày kết thúc (YYYY-MM-DD)', '終了日 (YYYY-MM-DD)'), secondaryExample: '2026-12-21' }
const timeEnd = { secondaryLabel: label('End (HH:mm)', 'Giờ kết thúc (HH:mm)', '終了時刻 (HH:mm)'), secondaryExample: '01:30' }
const cronFields = [['minute', 0, 59], ['hour', 0, 23], ['dayOfMonth', 1, 31], ['month', 1, 12], ['dayOfWeek', 0, 7]]
function verifyCron(expression) {
  const terms = expression.trim().split(/\s+/)
  if (terms.length !== cronFields.length) throw new Error('Expected five cron fields.')
  for (const [index, [name, min, max]] of cronFields.entries()) {
    for (const term of terms[index].split(',')) {
      const match = /^(\*|(\d{1,2})(?:-(\d{1,2}))?)(?:\/(\d{1,2}))?$/.exec(term)
      if (!match) throw new Error('Invalid cron field: ' + name)
      const start = Number(match[2] ?? min)
      const end = Number(match[3] ?? (match[1] === '*' ? max : start))
      if (start < min || end > max || start > end || (match[4] && (Number(match[4]) < 1 || Number(match[4]) > max || (match[2] && !match[3])))) {
        throw new Error('Out-of-range cron field: ' + name)
      }
    }
  }
  return terms
}
const json = (value) => JSON.stringify(value, null, 2)
const dateTools = [
  describe(106, 'Unix Timestamp Converter', 'Đổi Unix timestamp', 'UNIXタイムスタンプ変換', '1735689600', (input, _, opts) => {
    const unit = opts?.unit === 'milliseconds' ? 1 : 1000
    const unixSyntax = unit === 1000 ? /^-?\d+(?:\.\d{1,3})?$/ : /^-?\d+$/
    if (unixSyntax.test(input.trim())) {
      const [whole, fraction] = input.trim().split('.')
      const signedFraction = Number((fraction || '').padEnd(3, '0')) * (whole.startsWith('-') ? -1 : 1)
      const date = new Date(Number(whole) * unit + signedFraction)
      if (!Number.isFinite(date.getTime()) || date.toISOString().length !== 24) throw new Error('Timestamp outside the supported range.')
      return date.toISOString()
    }
    return String(instant(input).getTime() / unit)
  }, { options: [select('unit', label('Unix unit', 'Đơn vị Unix', 'UNIX単位'), ['seconds', 'milliseconds'])] }),
  describe(107, 'Date Format Converter', 'Đổi định dạng ngày', '日付書式変換', '2026-12-16', (input, _, opts) => {
    const [y, m, d] = dateLabel(utcDate(input)).split('-')
    return ({ 'DD/MM/YYYY': [d, m, y].join('/'), 'MM/DD/YYYY': [m, d, y].join('/'), 'YYYY/MM/DD': [y, m, d].join('/'), 'YYYY年MM月DD日': y + '年' + m + '月' + d + '日' })[opts?.output || 'DD/MM/YYYY']
  }, { options: [select('output', label('Output format', 'Định dạng kết quả', '出力形式'), ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY/MM/DD', 'YYYY年MM月DD日'])] }),
  describe(108, 'Date Difference Calculator', 'Tính chênh lệch ngày', '日付差分計算', '2026-12-16', (input, end) => String((utcDate(end) - utcDate(input)) / dayMs), dateEnd),
  describe(109, 'Time Difference Calculator', 'Tính chênh lệch giờ', '時刻差分計算', '21:40', (input, end) => minutes((clock(end) - clock(input) + 1440) % 1440), timeEnd),
  describe(110, 'Timezone Converter', 'Đổi múi giờ', 'タイムゾーン変換', '2026-12-16T09:00:00+07:00', (input, timezone) => {
    try {
      const date = instant(input)
      const tz = timezone.trim()
      if (!tz || /^[+-]/.test(tz)) throw new Error('Expected an IANA time zone.')
      return new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'longOffset', timeZone: tz }).format(date) + ' [' + tz + ']'
    } catch (error) {
      if (error instanceof RangeError) throw new Error('Invalid IANA time zone.')
      throw error
    }
  }, { secondaryLabel: label('IANA time zone', 'Múi giờ IANA', 'IANAタイムゾーン'), secondaryExample: 'Asia/Tokyo' }),
  describe(111, 'Cron Expression Generator', 'Tạo biểu thức cron', 'cron式生成', '0; 9; *; *; 1-5', (input) => {
    const terms = input.trim().split(/\s*;\s*/)
    return verifyCron(terms.join(' ')).join(' ')
  }, { inputLabel: label('Five fields separated by semicolons', 'Năm trường, ngăn cách bằng dấu chấm phẩy', '5項目をセミコロンで区切る') }),
  describe(112, 'Cron Expression Parser', 'Phân tích biểu thức cron', 'cron式解析', '*/15 9-17 * * 1-5', (input) => {
    const terms = verifyCron(input)
    return json(Object.fromEntries(cronFields.map(([name], index) => [name, terms[index]])))
  }),
  describe(113, 'Work Time Calculator', 'Tính giờ làm việc', '実働時間計算', '09:00, 18:00, 60', (input) => minutes(scheduleDuration(input)),
    { inputLabel: label('Start HH:mm, end HH:mm, break minutes', 'Giờ bắt đầu HH:mm, giờ kết thúc HH:mm, phút nghỉ', '開始 HH:mm、終了 HH:mm、休憩分') }),
  describe(114, 'Overtime Calculator', 'Tính giờ tăng ca', '残業時間計算', '09:00, 19:20, 60', (input, standard) => minutes(Math.max(0, scheduleDuration(input) - clock(standard))),
    { secondaryLabel: label('Regular work duration (HH:mm)', 'Thời lượng làm việc chuẩn (HH:mm)', '所定労働時間 (HH:mm)'), secondaryExample: '08:00' }),
  describe(115, 'Business Days Calculator', 'Đếm ngày làm việc', '営業日数計算', '2026-12-16', (input, end) => {
    const first = utcDate(input)
    const days = (utcDate(end) - first) / dayMs + 1
    if (days < 1) throw new Error('End date precedes start date.')
    let weekdays = Math.floor(days / 7) * 5
    for (let index = 0; index < days % 7; index++) {
      const day = (first.getUTCDay() + index) % 7
      if (day >= 1 && day <= 5) weekdays++
    }
    return String(weekdays)
  }, { ...dateEnd, inputLabel: label('Start date (inclusive, Monday–Friday)', 'Ngày bắt đầu (tính hai đầu, thứ Hai–Sáu)', '開始日（両端を含む、月曜〜金曜）') }),
  describe(117, 'ISO 8601 Converter', 'Chuẩn hóa ISO 8601', 'ISO 8601変換', '2026-12-16T09:00:00+07:00',
    (input) => (/^\d{4}-\d{2}-\d{2}$/.test(input.trim()) ? utcDate(input) : instant(input)).toISOString()),
]

const kanaWidth = new Map()
for (let code = 0xff61; code <= 0xff9f; code++) {
  const half = String.fromCharCode(code)
  kanaWidth.set(half, half.normalize('NFKC'))
}
const halfKana = new Map([...kanaWidth.entries()].map(([half, full]) => [full, half]))
for (const half of kanaWidth.keys()) {
  for (const dot of ['ﾞ', 'ﾟ']) {
    const full = (half + dot).normalize('NFKC')
    if ([...full].length === 1) halfKana.set(full, half + dot)
  }
}
const composeKana = (input) => input.replace(/[\u3041-\u30FF][\u3099\u309A]/g, (sequence) => sequence.normalize('NFC'))
function narrow(input) {
  return Array.from(composeKana(input), (char) => {
    if (char === '　') return ' '
    const code = char.codePointAt(0)
    if (code >= 0xff01 && code <= 0xff5e) return String.fromCharCode(code - 0xfee0)
    return halfKana.get(char) ?? char
  }).join('')
}
function wide(input) {
  return input.replace(/[\uFF61-\uFF9F][\uFF9E\uFF9F]?|[ -~]/g, (text) => {
    if (text === ' ') return '　'
    const code = text.charCodeAt(0)
    if (code >= 0x21 && code <= 0x7e) return String.fromCharCode(code + 0xfee0)
    return text.normalize('NFKC')
  })
}
const translitKana = (input, toKata) => composeKana(input).replace(
  toKata ? /[\u3041-\u3096\u309D\u309E]/g : /[\u30A1-\u30F6\u30FD\u30FE]/g,
  (char) => String.fromCharCode(char.charCodeAt(0) + (toKata ? 0x60 : -0x60)),
)
const syllablePairs = `
あ:a い:i う:u え:e お:o か:ka き:ki く:ku け:ke こ:ko さ:sa し:shi す:su せ:se そ:so
た:ta ち:chi つ:tsu て:te と:to な:na に:ni ぬ:nu ね:ne の:no は:ha ひ:hi ふ:fu へ:he ほ:ho
ま:ma み:mi む:mu め:me も:mo や:ya ゆ:yu よ:yo ら:ra り:ri る:ru れ:re ろ:ro
わ:wa を:wo ゐ:wi ゑ:we が:ga ぎ:gi ぐ:gu げ:ge ご:go ざ:za じ:ji ず:zu ぜ:ze ぞ:zo
だ:da ぢ:di づ:du で:de ど:do ば:ba び:bi ぶ:bu べ:be ぼ:bo ぱ:pa ぴ:pi ぷ:pu ぺ:pe ぽ:po
きゃ:kya きゅ:kyu きょ:kyo しゃ:sha しゅ:shu しょ:sho ちゃ:cha ちゅ:chu ちょ:cho
にゃ:nya にゅ:nyu にょ:nyo ひゃ:hya ひゅ:hyu ひょ:hyo みゃ:mya みゅ:myu みょ:myo
りゃ:rya りゅ:ryu りょ:ryo ぎゃ:gya ぎゅ:gyu ぎょ:gyo じゃ:ja じゅ:ju じょ:jo
びゃ:bya びゅ:byu びょ:byo ぴゃ:pya ぴゅ:pyu ぴょ:pyo ゔ:vu
ふぁ:fa ふぃ:fi ふぇ:fe ふぉ:fo てぃ:ti でぃ:dhi しぇ:she ちぇ:che じぇ:je うぃ:whi うぇ:whe うぉ:who
ぁ:xa ぃ:xi ぅ:xu ぇ:xe ぉ:xo ゃ:xya ゅ:xyu ょ:xyo っ:xtsu ゎ:xwa
`.trim().split(/\s+/).map((pair) => pair.split(':'))
const kanaToLatinMap = new Map(syllablePairs)
const latinToKanaMap = new Map(syllablePairs.map(([hiragana, romaji]) => [romaji, hiragana]))
function kanaToLatin(input) {
  const source = translitKana(input.replace(/[\uFF61-\uFF9F]+/g, (value) => value.normalize('NFKC')), false)
  let result = ''
  for (let index = 0; index < source.length; index++) {
    const char = source[index]
    const next = source[index + 1] || ''
    const pair = kanaToLatinMap.get(char + next)
    const following = kanaToLatinMap.get(source.slice(index + 1, index + 3)) || kanaToLatinMap.get(next) || ''
    if (pair && next) {
      result += pair
      index++
    } else if (char === 'っ' && /^[bcdfghjklmpqrstvwxyz]/.test(following)) {
      result += following[0]
    } else if (char === 'ん') {
      result += /^[aeiouyn]/.test(following) ? "n'" : 'n'
    } else if (char === 'ー') {
      result += '-'
    } else {
      result += kanaToLatinMap.get(char) ?? char
    }
  }
  return result
}
function latinToKana(input) {
  const source = input.replace(/[A-Z]/g, (char) => char.toLowerCase())
  let result = ''
  for (let index = 0; index < source.length;) {
    const char = source[index]
    const next = source[index + 1] || ''
    if (char === 'n' && (next === "'" || !/^[aeiouy]/.test(next))) {
      result += 'ん'
      index += next === "'" ? 2 : 1
      continue
    }
    if (char === next && /^[bcdfghjklmpqrstvwxyz]$/.test(char)) {
      result += 'っ'
      index++
      continue
    }
    const token = [4, 3, 2, 1].map((length) => source.slice(index, index + length)).find((chunk) => latinToKanaMap.has(chunk))
    if (token) {
      result += latinToKanaMap.get(token)
      index += token.length
    } else {
      const original = input[index]
      if (/^[a-z]$/.test(char)) throw new Error('Unsupported romaji at position ' + (index + 1))
      result += char === '-' ? 'ー' : original
      index++
    }
  }
  return result
}

const hex = (byte) => pad(byte.toString(16)).toUpperCase()
function hexBytes(input) {
  const stripped = input.trim()
  if (!stripped) return new Uint8Array()
  const groups = stripped.split(/\s+/)
  if (groups.some((group) => !/^(?:[0-9a-fA-F]{2})+$/.test(group))) {
    throw new Error('Expected hexadecimal byte pairs, optionally separated by whitespace.')
  }
  const pairs = groups.join('').match(/../g)
  return Uint8Array.from(pairs, (pair) => Number.parseInt(pair, 16))
}
function decodeJapanese(bytes) {
  try {
    return new TextDecoder('shift_jis', { fatal: true }).decode(bytes)
  } catch {
    throw new Error('Invalid Shift-JIS/Windows-31J byte sequence.')
  }
}
let japaneseEncodeIndex
function japaneseEncodingMap() {
  const decoder = new TextDecoder('shift_jis', { fatal: true })
  const index = new Map()
  const remember = (codes) => {
    try {
      const key = decoder.decode(Uint8Array.from(codes))
      if ([...key].length === 1 && !index.has(key)) index.set(key, codes)
    } catch {
      // Skip undefined byte assignments.
    }
  }
  for (let byte = 0; byte <= 0xff; byte++) remember([byte])
  for (let lead = 0x81; lead <= 0xfc; lead++) {
    if (lead > 0x9f && lead < 0xe0) continue
    for (let trail = 0x40; trail <= 0xfc; trail++) {
      if (trail !== 0x7f) remember([lead, trail])
    }
  }
  return index
}
function encodeJapanese(input) {
  japaneseEncodeIndex ??= japaneseEncodingMap()
  const bytes = []
  for (const char of input) {
    const codes = japaneseEncodeIndex.get(char)
    if (!codes) throw new Error('Character unavailable in this encoding: U+' + char.codePointAt(0).toString(16).toUpperCase())
    bytes.push(...codes)
  }
  return bytes
}

const japaneseEras = [
  { name: '令和', start: '2019-05-01' },
  { name: '平成', start: '1989-01-08' },
  { name: '昭和', start: '1926-12-25' },
  { name: '大正', start: '1912-07-30' },
  { name: '明治', start: '1868-10-23' },
]
function eraDate(input) {
  const value = input.trim().replace(/[０-９]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
  const eraFields = /^(明治|大正|昭和|平成|令和)(元|[0-9]{1,4})年([0-9]{1,2})月([0-9]{1,2})日$/.exec(value)
  if (eraFields) {
    const [, name, eraYear, month, day] = eraFields
    const index = japaneseEras.findIndex((era) => era.name === name)
    const era = japaneseEras[index]
    const year = Number(era.start.slice(0, 4)) + (eraYear === '元' ? 1 : Number(eraYear)) - 1
    const calendar = dateLabel(utcDate(pad(year, 4) + '-' + pad(month) + '-' + pad(day)))
    if (calendar < era.start || (index > 0 && calendar >= japaneseEras[index - 1].start)) {
      throw new Error('Date is outside this era.')
    }
    return calendar
  }
  const calendar = dateLabel(utcDate(value))
  const era = japaneseEras.find(({ start }) => start <= calendar)
  if (!era) throw new Error('Supported dates begin on 1868-10-23.')
  const [year, month, day] = calendar.split('-').map(Number)
  const eraYear = year - Number(era.start.slice(0, 4)) + 1
  return era.name + (eraYear === 1 ? '元' : eraYear) + '年' + month + '月' + day + '日'
}
function rowCount(input, maximum = 100) {
  const value = input.trim()
  if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > maximum) {
    throw new Error('Expected an integer between 1 and ' + maximum + '.')
  }
  return Number(value)
}
const countLabel = label('Number of examples (1–100)', 'Số mẫu (1–100)', 'サンプル数 (1〜100)')
const byteHexLabel = label('Shift-JIS / Windows-31J hexadecimal bytes', 'Byte Shift-JIS / Windows-31J dạng hex', 'Shift-JIS / Windows-31J の16進バイト')

const japaneseGlossary = [
  ['要件定義', 'yōken teigi', 'Định nghĩa yêu cầu', 'Requirements definition'],
  ['基本設計', 'kihon sekkei', 'Thiết kế cơ bản', 'High-level design'],
  ['詳細設計', 'shōsai sekkei', 'Thiết kế chi tiết', 'Detailed design'],
  ['単体試験', 'tantai shiken', 'Kiểm thử đơn vị', 'Unit test'],
  ['結合試験', 'ketsugō shiken', 'Kiểm thử tích hợp', 'Integration test'],
  ['受入試験', 'ukeire shiken', 'Kiểm thử nghiệm thu', 'Acceptance test'],
  ['試験項目', 'shiken kōmoku', 'Hạng mục kiểm thử', 'Test item'],
  ['期待結果', 'kitai kekka', 'Kết quả mong đợi', 'Expected result'],
  ['実行結果', 'jikkō kekka', 'Kết quả thực tế', 'Actual result'],
  ['不具合', 'fuguai', 'Lỗi', 'Defect'],
  ['再現手順', 'saigen tejun', 'Các bước tái hiện', 'Steps to reproduce'],
  ['改修', 'kaishū', 'Chỉnh sửa hệ thống', 'System modification'],
  ['差戻し', 'sashimodoshi', 'Trả về để chỉnh sửa', 'Return for revision'],
  ['桁数', 'ketasū', 'Số chữ số', 'Digit count'],
  ['排他制御', 'haita seigyo', 'Kiểm soát truy cập đồng thời', 'Concurrency control'],
  ['異常系', 'ijōkei', 'Luồng bất thường', 'Exceptional path'],
  ['正常系', 'seijōkei', 'Luồng bình thường', 'Normal path'],
  ['環境変数', 'kankyō hensū', 'Biến môi trường', 'Environment variable'],
  ['文字化け', 'mojibake', 'Lỗi hiển thị do sai mã hóa', 'Garbled text'],
  ['文字コード', 'moji kōdo', 'Mã hóa ký tự', 'Character encoding'],
  ['参照整合性', 'sanshō seigōsei', 'Toàn vẹn tham chiếu', 'Referential integrity'],
  ['障害対応', 'shōgai taiō', 'Xử lý sự cố', 'Incident response'],
]
const variableDictionary = [
  ['申請番号', 'applicationNumber', 'application_number', 'Mã đơn đề nghị'],
  ['承認者', 'approver', 'approver', 'Người phê duyệt'],
  ['承認日', 'approvalDate', 'approval_date', 'Ngày phê duyệt'],
  ['回付順', 'routingOrder', 'routing_order', 'Thứ tự luân chuyển'],
  ['添付ファイル', 'attachment', 'attachment', 'Tệp đính kèm'],
  ['操作区分', 'operationType', 'operation_type', 'Loại thao tác'],
  ['表示順', 'displayOrder', 'display_order', 'Thứ tự hiển thị'],
  ['氏名', 'fullName', 'full_name', 'Họ tên'],
  ['更新日時', 'updatedAt', 'updated_at', 'Thời điểm cập nhật'],
  ['作成日時', 'createdAt', 'created_at', 'Thời điểm tạo'],
  ['郵便番号', 'postalCode', 'postal_code', 'Mã bưu chính'],
  ['処理件数', 'processedCount', 'processed_count', 'Số bản ghi đã xử lý'],
  ['営業日', 'businessDay', 'business_day', 'Ngày làm việc'],
  ['論理削除フラグ', 'deletedFlag', 'deleted_flag', 'Cờ xóa mềm'],
]
const lookup = (dictionary, input) => {
  const key = input.trim().normalize('NFKC').toLowerCase()
  const rows = dictionary.filter((row) => row.some((term) => term.normalize('NFKC').toLowerCase().includes(key)))
  return rows.length ? rows.map((row) => row.join(' | ')).join('\n') : '—'
}
function titleText(input) {
  const text = input.trim()
  if (!text || text.length > 150 || /[\r\n]/.test(text)) throw new Error('Expected a title of 1–150 characters on one line.')
  return text
}
const markdown = (value) => value.replace(/[\x5c`*_{}\[\]<>()#+!|]/g, '\\$&')
const mdSections = (title, fields) => '# ' + markdown(title) + '\n\n' + fields.map((field) => '## ' + field + '\n\n- …').join('\n\n') + '\n'
const generatedMarkdown = { extension: 'md' }
const japaneseTools = [
  describe(118, 'Full-width to Half-width', 'Chuyển toàn chiều rộng sang bán chiều rộng', '全角→半角変換', 'ＰＣ　１２３　ガッツ', narrow),
  describe(119, 'Half-width to Full-width', 'Chuyển bán chiều rộng sang toàn chiều rộng', '半角→全角変換', 'PC 123 ｶﾞｯﾂ', wide),
  describe(120, 'Hiragana to Katakana', 'Chuyển Hiragana sang Katakana', 'ひらがな→カタカナ変換', 'こんにちは、ひらがな。', (input) => translitKana(input, true)),
  describe(121, 'Katakana to Hiragana', 'Chuyển Katakana sang Hiragana', 'カタカナ→ひらがな変換', 'コンニチハ、カタカナ。', (input) => translitKana(input, false)),
  describe(122, 'Kana to Romaji', 'Chuyển Kana sang Romaji', 'かな→ローマ字変換', 'がっこう、コンピューター', kanaToLatin),
  describe(123, 'Romaji to Kana', 'Chuyển Romaji sang Kana', 'ローマ字→かな変換', 'gakkou, konpyu-ta-', (input, _, opts) => {
    const hiragana = latinToKana(input)
    return opts?.kana === 'Katakana' ? translitKana(hiragana, true) : hiragana
  }, { options: [select('kana', label('Output kana', 'Bảng kana đầu ra', '出力かな'), ['Hiragana', 'Katakana'])] }),
  describe(124, 'Japanese Character Counter', 'Đếm ký tự tiếng Nhật', '日本語文字数カウンター', '日本語 かな カナ ｶﾞ 👩‍💻 が', (input) => {
    const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' })
    let graphemes = 0
    for (const _ of segmenter.segment(input)) graphemes++
    return json({
      graphemes,
      codePoints: [...input].length,
      utf16CodeUnits: input.length,
      kanji: (input.match(/\p{Unified_Ideograph}/gu) || []).length,
      hiragana: (input.match(/\p{Script=Hiragana}/gu) || []).length,
      katakana: (input.match(/\p{Script=Katakana}/gu) || []).length,
    })
  }),
  describe(125, 'Japanese Byte Counter', 'Đếm byte văn bản tiếng Nhật', '日本語バイト数カウンター', '日本語 ｶﾞ', (input, _, opts) => {
    if (opts?.encoding === 'Shift-JIS / Windows-31J') return String(encodeJapanese(input).length)
    return String(new TextEncoder().encode(input).length)
  }, { options: [select('encoding', label('Encoding', 'Mã hóa', '文字コード'), ['UTF-8', 'Shift-JIS / Windows-31J'])] }),
  describe(126, 'Shift-JIS to UTF-8', 'Chuyển Shift-JIS sang UTF-8', 'Shift-JIS→UTF-8変換', '93 FA 96 7B 8C EA', (input) => decodeJapanese(hexBytes(input)), {
    inputLabel: byteHexLabel,
    extension: 'txt',
    download: (output) => new Blob([new TextEncoder().encode(output)], { type: 'text/plain;charset=utf-8' }),
  }),
  describe(127, 'UTF-8 to Shift-JIS', 'Chuyển UTF-8 sang Shift-JIS', 'UTF-8→Shift-JIS変換', '日本語', (input) => encodeJapanese(input.replace(/^\uFEFF/, '')).map(hex).join(' '), {
    extension: 'txt',
    download: (output) => new Blob([hexBytes(output)], { type: 'text/plain;charset=shift_jis' }),
  }),
  describe(128, 'Japanese Name Test Data Generator', 'Tạo dữ liệu tên Nhật kiểm thử', '日本人名テストデータ生成', '5', (input) => {
    const familyNames = ['山里', '松川', '桜井', '広瀬', '森原', '小田', '川島', '川村', '伊東', '小原']
    const givenNames = ['葵', '明花', '里緒', '悠希', '結衣', '夏帆', '大樹', '朔', '祐太', '遥']
    return Array.from({ length: rowCount(input) }, (_, index) => [familyNames[index % 10], givenNames[(Math.floor(index / 10) + index) % 10]].join(' ')).join('\n')
  }, { inputLabel: countLabel }),
  describe(129, 'Japanese Address Test Data Generator', 'Tạo địa chỉ Nhật kiểm thử', '日本住所テストデータ生成', '5', (input) => {
    const cities = ['試験市', '仮想市', '検証市', '例示市', '動作確認市']
    return Array.from({ length: rowCount(input) }, (_, index) => '〒000-' + pad(index + 1, 4) + ' 架空県' + cities[index % cities.length] + 'サンプル町' + (Math.floor(index / 10) + 1) + '丁目' + (index % 10 + 1) + '番1号')
      .join('\n')
  }, { inputLabel: countLabel }),
  describe(130, 'Japanese Postal Code Validator', 'Kiểm tra định dạng mã bưu chính Nhật', '日本の郵便番号の書式チェック', '〒１００－０００１', (input) => {
    const value = input.trim().normalize('NFKC').replace(/^〒\s*/, '')
    if (!/^\d{3}-?\d{4}$/.test(value)) throw new Error('Expected seven digits or NNN-NNNN.')
    return value.replace('-', '').replace(/^(\d{3})/, '$1-')
  }),
  describe(131, 'Japanese Phone Number Validator', 'Kiểm tra định dạng số điện thoại Nhật', '日本の電話番号の書式チェック', '+81 90-1234-5678', (input) => {
    const original = input.trim().normalize('NFKC')
    if (!/^\+?\d+(?:[ -]\d+)*$/.test(original)) throw new Error('Use digits with optional spaces or hyphens.')
    const digits = original.replace(/[ -]/g, '').replace(/^\+81(?=[1-9])/, '0')
    const type = /^(?:0120\d{6}|0800\d{7})$/.test(digits) ? 'tollFree'
      : /^(?:060|070|080|090)\d{8}$/.test(digits) ? 'mobile'
      : /^050\d{8}$/.test(digits) ? 'ip'
      : /^0570\d{6}$/.test(digits) ? 'sharedCost'
      : /^0[1-9]\d{8}$/.test(digits) && !/^0(?:50|60|70|80|90|120|570)/.test(digits) ? 'geographicFormat'
      : null
    if (!type) throw new Error('Expected a supported domestic number or +81 number.')
    return json({ scope: 'format', type, domestic: digits, e164: '+81' + digits.slice(1) })
  }),
  describe(132, 'Japanese Era Date Converter', 'Đổi ngày theo niên hiệu Nhật', '和暦・西暦変換', '2019-05-01', eraDate),
  describe(133, 'Japanese IT Glossary', 'Thuật ngữ IT tiếng Nhật', 'IT用語集（日本語）', '試験', (input) => lookup(japaneseGlossary, input)),
  describe(134, 'Japanese Specification Template', 'Mẫu đặc tả tiếng Nhật', '仕様書テンプレート', '申請管理機能', (input) => mdSections(titleText(input) + ' 仕様書', ['目的・適用範囲', '前提条件', '画面・操作フロー', '入力項目・入力チェック', '処理仕様', '例外処理・エラーメッセージ', 'データ・権限', '受入条件', '改訂履歴']), generatedMarkdown),
  describe(135, 'Japanese Test Case Template', 'Mẫu test case tiếng Nhật', 'テストケーステンプレート', '申請画面', (input) => mdSections(titleText(input) + ' テストケース', ['テストID・観点', '前提条件・事前データ', '操作手順', '期待結果', '実行環境・担当者', '実績・判定', 'エビデンス']), generatedMarkdown),
  describe(136, 'Japanese Bug Report Generator', 'Tạo báo cáo lỗi tiếng Nhật', '不具合報告書生成', '申請ボタンが反応しない', (input) => mdSections(titleText(input), ['発生環境・バージョン', '重要度・発生頻度', '事前条件', '再現手順', '期待結果', '実際の結果', '影響範囲', '添付資料']), generatedMarkdown),
  describe(137, 'Japanese Business Email Template', 'Mẫu email công việc tiếng Nhật', 'ビジネスメールテンプレート', '仕様書のご確認', (input, recipient, opts) => {
    const subject = titleText(input)
    const contact = recipient?.trim() ? titleText(recipient) : 'ご担当者'
    const body = ({
      request: 'お手数をおかけしますが、以下の内容をご確認いただけますでしょうか。',
      update: '以下のとおり、進捗をご報告いたします。',
      apology: 'このたびはご迷惑をおかけし、誠に申し訳ございません。現在の状況について、以下のとおりご報告いたします。',
    })[opts?.kind || 'request']
    return '件名：' + subject + '\n\n' + contact + (contact.endsWith('様') ? '' : ' 様') + '\n\nお世話になっております。［会社名］の［氏名］です。\n\n' + body + '\n\n［内容・期限・連絡先］\n\nどうぞよろしくお願いいたします。\n\n［署名］\n'
  }, { options: [select('kind', label('Email type', 'Loại email', 'メール種別'), ['request', 'update', 'apology'])], secondaryLabel: label('Recipient', 'Người nhận', '宛名'), secondaryExample: '田中' }),
  describe(138, 'Japanese Variable Name Dictionary', 'Từ điển tên biến tiếng Nhật', '変数名辞書（日本語）', '申請', (input) => lookup(variableDictionary, input)),
]

const jsonInput = (input) => {
  if (input.length > 250_000) throw new Error('JSON input exceeds 250,000 UTF-16 code units.')
  try {
    return JSON.parse(input)
  } catch {
    throw new Error('Expected valid JSON.')
  }
}
const objectInput = (input) => {
  const data = jsonInput(input)
  if (data === null || typeof data !== 'object' || Array.isArray(data)) throw new Error('Expected a JSON object.')
  return data
}
function intRange(input) {
  const data = objectInput(input)
  if (!Number.isSafeInteger(data.min) || !Number.isSafeInteger(data.max) || data.min > data.max ||
      data.min <= Number.MIN_SAFE_INTEGER || data.max >= Number.MAX_SAFE_INTEGER) {
    throw new Error('Expected ordered safe integers min and max with space for adjacent values.')
  }
  return data
}
function verifiedFactors(input, minFactors, maxFactors) {
  const factors = Object.entries(objectInput(input))
  if (factors.length < minFactors || factors.length > maxFactors || factors.some(([name, values]) =>
    !name.trim() || !Array.isArray(values) || values.length < 1 || values.length > 8 ||
    values.some((value) => !(value === null || ['string', 'number', 'boolean'].includes(typeof value)) || typeof value === 'number' && !Number.isFinite(value)) ||
    new Set(values).size !== values.length)) {
    throw new Error('Expected ' + minFactors + '–' + maxFactors + ' named factors, each with 1–8 unique primitive values.')
  }
  return factors
}
function pairwise(input) {
  const factors = verifiedFactors(input, 2, 6)
  const uncovered = new Set()
  const lengths = factors.map(([, values]) => values.length)
  const key = (left, leftValue, right, rightValue) => left < right
    ? [left, leftValue, right, rightValue].join(':')
    : [right, rightValue, left, leftValue].join(':')
  for (let left = 0; left < lengths.length; left++) {
    for (let right = left + 1; right < lengths.length; right++) {
      for (let a = 0; a < lengths[left]; a++) {
        for (let b = 0; b < lengths[right]; b++) uncovered.add(key(left, a, right, b))
      }
    }
  }
  const rows = []
  while (uncovered.size > 0) {
    const [left, a, right, b] = uncovered.values().next().value.split(':').map(Number)
    const indexes = Array(lengths.length).fill(-1)
    indexes[left] = a
    indexes[right] = b
    for (let column = 0; column < indexes.length; column++) {
      if (indexes[column] !== -1) continue
      let bestScore = -1
      for (let value = 0; value < lengths[column]; value++) {
        const score = indexes.filter((chosen, other) => other !== column && chosen !== -1 && uncovered.has(key(other, chosen, column, value))).length
        if (score > bestScore) {
          indexes[column] = value
          bestScore = score
        }
      }
    }
    for (let first = 0; first < indexes.length; first++) {
      for (let second = first + 1; second < indexes.length; second++) {
        uncovered.delete(key(first, indexes[first], second, indexes[second]))
      }
    }
    rows.push(Object.fromEntries(factors.map(([name, values], index) => [name, values[indexes[index]]])))
  }
  return json(rows)
}
function allCombinations(input) {
  const factors = verifiedFactors(input, 1, 8)
  if (factors.reduce((count, [, values]) => count * values.length, 1) > 1000) throw new Error('Limit: 1,000 test patterns.')
  let rows = [{}]
  for (const [name, values] of factors) {
    rows = rows.flatMap((row) => values.map((value) => ({ ...row, [name]: value })))
  }
  return json(rows)
}
function decisionTable(input) {
  const conditions = jsonInput(input)
  if (!Array.isArray(conditions) || conditions.length < 1 || conditions.length > 8 ||
      conditions.some((condition) => typeof condition !== 'string' || !condition.trim()) ||
      new Set(conditions).size !== conditions.length) throw new Error('Expected 1–8 unique condition names.')
  return json(Array.from({ length: 2 ** conditions.length }, (_, index) => ({
    rule: index + 1,
    conditions: Object.fromEntries(conditions.map((condition, shift) => [condition, Boolean(index & (1 << shift))])),
    action: '',
  })))
}
function jsonCompare(input, secondary) {
  const pending = [{ pointer: '', expected: jsonInput(input), actual: jsonInput(secondary) }]
  const differences = []
  for (let cursor = 0; cursor < pending.length; cursor++) {
    const { pointer, expected, actual } = pending[cursor]
    if (Object.is(expected, actual)) continue
    if (expected !== null && actual !== null && typeof expected === 'object' && typeof actual === 'object' &&
      Array.isArray(expected) === Array.isArray(actual)) {
      const keys = new Set([...Object.keys(expected), ...Object.keys(actual)])
      for (const key of keys) {
        const path = pointer + '/' + key.replace(/~/g, '~0').replace(/\//g, '~1')
        if (!Object.hasOwn(actual, key)) differences.push({ path, change: 'missing' })
        else if (!Object.hasOwn(expected, key)) differences.push({ path, change: 'unexpected' })
        else pending.push({ pointer: path, expected: expected[key], actual: actual[key] })
      }
    } else {
      differences.push({ path: pointer, change: 'different' })
    }
    if (pending.length > 40_000) throw new Error('Comparison exceeds 40,000 JSON nodes.')
  }
  return json({ equal: differences.length === 0, differenceCount: differences.length, differences: differences.slice(0, 500) })
}
function compareLines(input, secondary) {
  const left = input.split(/\r\n|\r|\n/)
  const right = secondary.split(/\r\n|\r|\n/)
  const count = Math.max(left.length, right.length)
  const differences = []
  let differenceCount = 0
  for (let index = 0; index < count; index++) {
    if (left[index] === right[index]) continue
    differenceCount++
    if (differences.length < 200) differences.push({ line: index + 1, expected: left[index] ?? null, actual: right[index] ?? null })
  }
  return json({ equal: differenceCount === 0, differenceCount, differences })
}
const actualLabel = label('Actual result', 'Kết quả thực tế', '実際の結果')
const qaTools = [
  describe(139, 'Template-based Test Case Generator', 'Tạo test case theo mẫu', 'テンプレート式テストケース生成', 'Kiểm tra thông báo xác nhận', (input, secondary) => {
    const title = titleText(input)
    const steps = secondary?.trim().split(/\r?\n/).filter((step) => step.trim()) ?? []
    const formattedSteps = steps.length ? steps.map((step, index) => (index + 1) + '. ' + markdown(step.trim())).join('\n') : '1. …'
    return '# ' + markdown(title) + '\n\n## Preconditions / Điều kiện / 前提条件\n\n- …\n\n## Steps / Thao tác / 手順\n\n' +
      formattedSteps + '\n\n## Expected / Mong đợi / 期待結果\n\n- …\n'
  }, { ...generatedMarkdown, secondaryLabel: label('One step per line', 'Mỗi bước trên một dòng', '手順を1行ずつ入力'), secondaryExample: 'Mở biểu mẫu\nNhấn lưu' }),
  describe(141, 'Boundary Value Generator', 'Tạo giá trị biên', '境界値生成', '{"min": 1, "max": 10}', (input) => {
    const { min, max } = intRange(input)
    const candidates = [min - 1, min, min + 1, max - 1, max, max + 1]
      .filter((value) => value >= min - 1 && value <= max + 1)
    return json([...new Set(candidates)].map((value) => ({ value, valid: value >= min && value <= max })))
  }),
  describe(142, 'Equivalence Partition Generator', 'Tạo lớp tương đương', '同値分割生成', '{"min": 1, "max": 10}', (input) => {
    const { min, max } = intRange(input)
    const representative = Number((BigInt(min) + BigInt(max)) / 2n)
    return json([
      { partition: 'below', example: min - 1, valid: false },
      { partition: 'inside', example: representative, valid: true },
      { partition: 'above', example: max + 1, valid: false },
    ])
  }),
  describe(143, 'Decision Table Generator', 'Tạo bảng quyết định', 'デシジョンテーブル生成', '["isMember", "hasStock"]', decisionTable),
  describe(144, 'Pairwise Test Generator', 'Tạo test bao phủ từng cặp', 'ペアワイズテスト生成', '{"language":["vi","ja","en"],"theme":["light","dark"],"device":["phone","desktop"]}', pairwise),
  describe(145, 'Test Pattern Generator', 'Tạo tổ hợp kiểm thử', 'テストパターン生成', '{"role":["guest","member"],"device":["mobile","desktop"]}', allCombinations),
  describe(146, 'Test Data Generator', 'Tạo dữ liệu kiểm thử', 'テストデータ生成', '6', (input, _, opts) => {
    return json(Array.from({ length: rowCount(input) }, (_, index) => {
      const id = index + 1
      if (opts?.fixture === 'inventory') return { id, itemCode: 'TEST-' + pad(id, 4), quantity: index % 12 }
      return { id, displayName: 'Test user ' + id, email: 'user' + id + '@example.test', active: index % 3 !== 0 }
    }))
  }, { inputLabel: countLabel, options: [select('fixture', label('Data shape', 'Dạng dữ liệu', 'データ型'), ['users', 'inventory'])] }),
  describe(147, 'Invalid Input Generator', 'Tạo đầu vào ngoài miền hợp lệ', '無効入力生成', '5', (input, _, opts) => {
    switch (opts?.kind ?? 'text-max-length') {
      case 'integer': return json(['', ' ', 'abc', 'NaN', '1.5', [], {}, null, false])
      case 'required': return json(['', ' ', '\t', '\r\n', null])
      default: {
        const limit = rowCount(input)
        return json(['a'.repeat(limit + 1), '語'.repeat(limit + 1), ' '.repeat(limit + 1)])
      }
    }
  }, { inputLabel: label('Character limit (1–100) for text-max-length', 'Giới hạn ký tự (1–100) cho text-max-length', 'text-max-length の最大文字数 (1〜100)'),
    options: [select('kind', label('Rule', 'Quy tắc', 'ルール'), ['text-max-length', 'integer', 'required'])] }),
  describe(148, 'Bug Report Generator', 'Tạo mẫu báo cáo lỗi', 'バグ報告書生成', 'Nút Lưu không phản hồi', (input) => mdSections(titleText(input), [
    'Environment / Môi trường / 環境',
    'Steps / Bước tái hiện / 再現手順',
    'Expected / Mong đợi / 期待結果',
    'Actual / Thực tế / 実行結果',
    'Impact / Ảnh hưởng / 影響',
    'Evidence / Bằng chứng / 証跡',
  ]), generatedMarkdown),
  describe(149, 'Test Report Generator', 'Tạo mẫu báo cáo kiểm thử', 'テスト報告書生成', 'Sprint 1', (input) => mdSections(titleText(input), [
    'Scope / Phạm vi / 対象範囲',
    'Environment / Môi trường / 環境',
    'Execution summary / Tổng hợp / 実施結果',
    'Open defects / Lỗi đang mở / 未解決の不具合',
    'Evidence / Bằng chứng / 証跡',
  ]), generatedMarkdown),
  describe(150, 'Test Progress Calculator', 'Tính tiến độ kiểm thử', 'テスト進捗計算', '{"pass": 36, "fail": 2, "blocked": 1, "pending": 1}', (input) => {
    const data = objectInput(input)
    const fields = ['pass', 'fail', 'blocked', 'pending']
    if (!Object.keys(data).length || Object.keys(data).some((key) => !fields.includes(key)) ||
        Object.values(data).some((count) => !Number.isSafeInteger(count) || count < 0 || count > 1_000_000)) {
      throw new Error('Expected pass, fail, blocked and/or pending counts of 0–1,000,000.')
    }
    const [pass, fail, blocked, pending] = fields.map((key) => data[key] ?? 0)
    const total = pass + fail + blocked + pending
    const executed = pass + fail
    const percent = (count, base) => base ? Math.round(count / base * 10_000) / 100 : null
    return json({ total, executed, blocked, pending, executionPercent: percent(executed, total), passPercentOfExecuted: percent(pass, executed) })
  }),
  describe(151, 'API Response Comparison', 'So sánh JSON phản hồi API', 'API応答JSON比較', '{"status":"success","data":{"id":1}}', jsonCompare, { secondaryLabel: actualLabel, secondaryExample: '{"data":{"id":2},"status":"success"}' }),
  describe(152, 'Expected vs Actual Comparison', 'So sánh mong đợi với thực tế', '期待結果と実際の結果の比較', 'Status: OK\nCount: 10', compareLines, { secondaryLabel: actualLabel, secondaryExample: 'Status: OK\nCount: 12' }),
]

export const tools = [...dateTools, ...japaneseTools, ...qaTools]
