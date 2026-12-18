/**
 * Local developer utilities. They return plain text and never issue network requests.
 */

const descriptors = []

function add(id, en, vi, ja, run, fields = {}) {
  descriptors.push({ id, en, vi, ja, run, ...fields })
}

function required(input, label) {
  if (!input.trim()) throw new Error(label + ' is required.')
  return input.trim()
}

function json(input) {
  try {
    return JSON.parse(input)
  } catch {
    throw new Error('Enter valid JSON.')
  }
}

function object(input) {
  const value = json(input)
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Enter a JSON object.')
  }
  return value
}

function format(value) {
  return JSON.stringify(value, null, 2)
}

function webUrl(input) {
  let url
  try {
    url = new URL(input.trim())
  } catch {
    throw new Error('Enter an absolute URL.')
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS URLs are supported.')
  }
  if (url.username || url.password) throw new Error('Remove credentials from the URL.')
  return url
}

function quoteShell(value) {
  return "'" + value.replaceAll("'", "'\\''") + "'"
}

add(157, 'cURL Generator', 'Tạo lệnh cURL', 'cURL コマンド生成', (input, secondary, options = {}) => {
  const url = webUrl(input)
  const method = options.method ?? 'GET'
  if (!['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'].includes(method)) {
    throw new Error('Invalid HTTP method.')
  }
  const args = ['curl', '--request', method]
  if (secondary && !['GET', 'HEAD'].includes(method)) {
    json(secondary)
    args.push('--header', quoteShell('Content-Type: application/json'), '--data-raw', quoteShell(secondary))
  }
  args.push('--', quoteShell(url.href))
  return args.join(' ')
}, {
  example: 'https://example.com/api/items',
  secondaryLabel: 'JSON body',
  secondaryExample: '{"name":"Việt Nam"}',
  options: [{ key: 'method', label: 'HTTP method', values: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] }]
})

const commonHttpCodes = {
  100: 'Continue', 101: 'Switching Protocols', 103: 'Early Hints',
  200: 'OK', 201: 'Created', 202: 'Accepted', 203: 'Non-Authoritative Information',
  204: 'No Content', 205: 'Reset Content', 206: 'Partial Content',
  300: 'Multiple Choices', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other',
  304: 'Not Modified', 307: 'Temporary Redirect', 308: 'Permanent Redirect',
  400: 'Bad Request', 401: 'Unauthorized', 402: 'Payment Required', 403: 'Forbidden',
  404: 'Not Found', 405: 'Method Not Allowed', 406: 'Not Acceptable', 407: 'Proxy Authentication Required',
  408: 'Request Timeout', 409: 'Conflict', 410: 'Gone', 411: 'Length Required', 412: 'Precondition Failed',
  413: 'Content Too Large', 414: 'URI Too Long', 415: 'Unsupported Media Type', 416: 'Range Not Satisfiable',
  417: 'Expectation Failed', 418: "I'm a teapot", 421: 'Misdirected Request', 422: 'Unprocessable Content',
  423: 'Locked', 424: 'Failed Dependency', 425: 'Too Early', 426: 'Upgrade Required',
  428: 'Precondition Required', 429: 'Too Many Requests', 431: 'Request Header Fields Too Large',
  451: 'Unavailable For Legal Reasons', 500: 'Internal Server Error', 501: 'Not Implemented',
  502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout', 505: 'HTTP Version Not Supported',
  506: 'Variant Also Negotiates', 507: 'Insufficient Storage', 508: 'Loop Detected',
  510: 'Not Extended', 511: 'Network Authentication Required'
}

add(161, 'HTTP Status Code Lookup', 'Tra cứu mã HTTP phổ biến', '主な HTTP ステータスコード検索', (input) => {
  const key = input.trim()
  if (!Object.hasOwn(commonHttpCodes, key)) throw new Error('This code is unavailable in the offline reference.')
  const group = ['Informational', 'Success', 'Redirection', 'Client Error', 'Server Error'][Number(key[0]) - 1]
  return key + ' ' + commonHttpCodes[key] + '\n' + group
}, { example: '429' })

add(162, 'HTTP Header Parser', 'Phân tích header HTTP', 'HTTP ヘッダー解析', (input) => {
  const headers = Object.create(null)
  for (const line of required(input, 'Headers').split(/\r?\n/u)) {
    const colon = line.indexOf(':')
    const name = line.slice(0, colon).toLowerCase()
    const value = line.slice(colon + 1).trim()
    if (colon < 1 || !/^[!#$%&'*+.^_`|~\w-]+$/u.test(name) || /[\u0000-\u0008\u000a-\u001f\u007f]/u.test(value)) {
      throw new Error('Invalid HTTP header line.')
    }
    ;(headers[name] ??= []).push(value)
  }
  return format(headers)
}, { example: 'Content-Type: application/json\nAccept: application/json\nAccept: text/plain', extension: 'json' })

add(163, 'URL Parser', 'Phân tích URL', 'URL 解析', (input) => {
  const url = webUrl(input)
  return format({
    href: url.href, origin: url.origin, protocol: url.protocol, hostname: url.hostname,
    port: url.port, pathname: url.pathname, search: url.search, hash: url.hash,
    queryEntries: [...url.searchParams]
  })
}, { example: 'https://example.com:8443/検索?q=Việt+Nam&q=日本#results', extension: 'json' })

add(164, 'Query String Builder', 'Tạo chuỗi truy vấn', 'クエリ文字列生成', (input) => {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(object(input))) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (!['string', 'number', 'boolean'].includes(typeof item)) throw new Error('Use strings, numbers, booleans, or arrays of those values.')
      query.append(key, String(item))
    }
  }
  return query.toString()
}, { example: '{"q":["Việt Nam","日本"],"page":1}' })

function ipV4(input) {
  const chunks = input.split('.')
  return chunks.length === 4 && chunks.every((part) => /^(0|[1-9]\d{0,2})$/u.test(part) && Number(part) <= 255)
}

function ipV6(input) {
  if (!input.includes(':') || !/^[a-f\d:.]+$/iu.test(input)) return false
  try {
    return Boolean(new URL('https://[' + input + ']/').hostname)
  } catch {
    return false
  }
}

add(165, 'IP Address Validator', 'Kiểm tra địa chỉ IP', 'IP アドレス検証', (input) => {
  const ip = input.trim()
  if (ipV4(ip)) return 'IPv4'
  if (ipV6(ip)) return 'IPv6'
  throw new Error('Invalid IPv4 or IPv6 address.')
}, { example: '2001:db8::1' })

function dotted(value) {
  return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join('.')
}

add(166, 'Subnet Calculator', 'Tính subnet IPv4', 'IPv4 サブネット計算', (input) => {
  const match = /^([^/]+)\/(0|[1-9]\d?)$/u.exec(input.trim())
  if (!match || !ipV4(match[1]) || Number(match[2]) > 32) throw new Error('Enter an IPv4 CIDR such as 192.0.2.100/24.')
  const prefix = Number(match[2])
  const address = match[1].split('.').reduce((result, part) => (result << 8) | Number(part), 0) >>> 0
  const count = 2 ** (32 - prefix)
  const network = Math.floor(address / count) * count
  const last = network + count - 1
  return format({
    prefix, network: dotted(network), netmask: dotted(2 ** 32 - count),
    broadcast: prefix < 31 ? dotted(last) : null,
    firstHost: dotted(prefix < 31 ? network + 1 : network),
    lastHost: dotted(prefix < 31 ? last - 1 : last),
    usableAddresses: prefix < 31 ? count - 2 : count
  })
}, { example: '192.0.2.100/24', extension: 'json' })

add(169, 'API Mock Response Generator', 'Tạo phản hồi API giả lập', 'API モックレスポンス生成', (input, secondary) => {
  const body = json(input)
  const status = Number(secondary?.trim() || 200)
  if (!Object.hasOwn(commonHttpCodes, status) || status < 200) throw new Error('Use a supported final HTTP status.')
  if ([204, 205, 304].includes(status)) {
    if (body !== null) throw new Error('This status requires an empty response body. Enter null.')
    return 'HTTP/1.1 ' + status + ' ' + commonHttpCodes[status] + '\r\n\r\n'
  }
  const output = format(body)
  return 'HTTP/1.1 ' + status + ' ' + commonHttpCodes[status] + '\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: ' + new TextEncoder().encode(output).length + '\r\n\r\n' + output
}, { example: '{"message":"Xin chào 日本"}', secondaryLabel: 'HTTP status', secondaryExample: '200' })

function delimitedChanges(input, secondary) {
  const left = input.split(/\r\n|\n/u)
  const right = (secondary ?? '').split(/\r\n|\n/u)
  if (left.length > 1000 || right.length > 1000) throw new Error('Limit each editor to 1,000 lines.')
  const lengths = Array.from({ length: left.length + 1 }, () => new Uint16Array(right.length + 1))
  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      lengths[i][j] = left[i] === right[j] ? 1 + lengths[i + 1][j + 1] : Math.max(lengths[i + 1][j], lengths[i][j + 1])
    }
  }
  const lines = []
  let i = 0
  let j = 0
  while (i < left.length || j < right.length) {
    if (i < left.length && j < right.length && left[i] === right[j]) {
      lines.push('  ' + left[i])
      i += 1
      j += 1
    } else if (i < left.length && (j === right.length || lengths[i + 1][j] >= lengths[i][j + 1])) {
      lines.push('- ' + left[i])
      i += 1
    } else {
      lines.push('+ ' + right[j])
      j += 1
    }
  }
  return lines.join('\n')
}

add(182, 'Code Diff', 'So sánh mã nguồn', 'コード差分', delimitedChanges, {
  example: 'const region = "Việt Nam"\nconsole.log(region)',
  secondaryLabel: 'Modified code',
  secondaryExample: 'const region = "日本"\nconsole.log(region)',
  extension: 'diff'
})

function identifier(input, label, { className = false } = {}) {
  const pattern = className ? /^[A-Z][\w$]{0,63}$/u : /^[a-zA-Z_$][\w$]{0,63}$/u
  const name = required(input, label)
  if (!pattern.test(name) || /^(abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|final|finally|float|for|goto|if|implements|import|instanceof|int|interface|long|native|new|package|private|protected|public|record|return|short|static|strictfp|super|switch|synchronized|this|throw|throws|transient|try|void|volatile|while|true|false|null|var|yield|_)$/u.test(name)) {
    throw new Error('Invalid identifier for ' + label + '.')
  }
  return name
}

function propertyTypes(type, value, depth = 0) {
  if (depth > 12) throw new Error('JSON nesting exceeds 12 levels.')
  if (value === null) return type === 'java' ? 'Object' : 'null'
  if (typeof value === 'number') {
    if (type === 'ts') return 'number'
    return Number.isInteger(value) ? (Number.isSafeInteger(value) ? 'Long' : 'java.math.BigInteger') : 'Double'
  }
  if (typeof value === 'boolean') return type === 'java' ? 'Boolean' : 'boolean'
  if (typeof value === 'string') return type === 'java' ? 'String' : 'string'
  if (Array.isArray(value)) {
    const items = [...new Set(value.map((item) => propertyTypes(type, item, depth + 1)))]
    if (type === 'java') return 'java.util.List<' + (items.length === 1 ? items[0] : 'Object') + '>'
    return items.length ? 'Array<' + items.join(' | ') + '>' : 'unknown[]'
  }
  if (type === 'java') return 'java.util.Map<String, Object>'
  return '{ ' + Object.entries(value).map(([key, item]) => JSON.stringify(key) + ': ' + propertyTypes(type, item, depth + 1) + ';').join(' ') + ' }'
}

function beans(input, secondary, dto) {
  const name = identifier(secondary || (dto ? 'ExampleDto' : 'Example'), 'class name', { className: true })
  const entries = Object.entries(object(input))
  if (!entries.length) throw new Error('Enter at least one property.')
  const suffixes = new Set()
  const fields = []
  const accessors = []
  for (const [key, value] of entries) {
    identifier(key, 'property name')
    const suffix = key[0].toUpperCase() + key.slice(1)
    if (suffix === 'Class' || suffixes.has(suffix)) throw new Error('Property names conflict with Java accessor names.')
    suffixes.add(suffix)
    const type = propertyTypes('java', value)
    fields.push('    private ' + type + ' ' + key + ';')
    accessors.push('    public ' + type + ' get' + suffix + '() {\n        return ' + key + ';\n    }',
      '    public void set' + suffix + '(' + type + ' ' + key + ') {\n        this.' + key + ' = ' + key + ';\n    }')
  }
  return 'public ' + (dto ? 'final ' : '') + 'class ' + name + ' {\n' + fields.join('\n') + '\n\n' + accessors.join('\n\n') + '\n}\n'
}

const javaExample = { example: '{"name":"日本","active":true,"count":2}', secondaryLabel: 'Class name', extension: 'java' }
add(183, 'Java POJO Generator', 'Tạo Java POJO', 'Java POJO 生成', (input, secondary) => beans(input, secondary, false), { ...javaExample, secondaryExample: 'Profile' })
add(184, 'Java DTO Generator', 'Tạo Java DTO', 'Java DTO 生成', (input, secondary) => beans(input, secondary, true), { ...javaExample, secondaryExample: 'ProfileDto' })

add(186, 'Java Enum Generator', 'Tạo Java enum', 'Java enum 生成', (input, secondary) => {
  const name = identifier(secondary || 'Example', 'enum name', { className: true })
  const constants = required(input, 'Constants').split(/[,\r\n]+/u).map((value) => value.trim()).filter(Boolean)
  if (constants.some((value) => !/^[A-Z][A-Z0-9_]{0,63}$/u.test(value)) || new Set(constants).size !== constants.length) {
    throw new Error('Use unique uppercase constants such as IN_PROGRESS.')
  }
  return 'public enum ' + name + ' {\n    ' + constants.join(',\n    ') + ';\n}\n'
}, { example: 'OPEN\nIN_PROGRESS\nCLOSED', secondaryLabel: 'Enum name', secondaryExample: 'TicketStatus', extension: 'java' })

add(187, 'TypeScript Type Generator', 'Tạo kiểu TypeScript từ JSON', 'JSON から TypeScript 型を生成', (input, secondary) => {
  const name = identifier(secondary || 'Example', 'type name', { className: true })
  return 'export type ' + name + ' = ' + propertyTypes('ts', json(input)) + '\n'
}, { example: '{"display-name":"日本","items":[{"id":1},null]}', secondaryLabel: 'Type name', secondaryExample: 'Profile', extension: 'ts' })

add(188, 'React Component Generator', 'Tạo component React', 'React コンポーネント生成', (input, secondary) => {
  const name = identifier(input, 'component name', { className: true })
  const config = secondary?.trim() ? object(secondary) : {}
  const permittedTypes = new Set(['string', 'number', 'boolean', 'ReactNode'])
  const properties = Object.entries(config).map(([rawKey, type]) => {
    const optional = rawKey.endsWith('?')
    const key = optional ? rawKey.slice(0, -1) : rawKey
    if (!/^[a-zA-Z_$][\w$]*$/u.test(key) || !permittedTypes.has(type)) throw new Error('Invalid React prop name or type.')
    return { key, optional, type }
  })
  if (new Set(properties.map(({ key }) => key)).size !== properties.length) throw new Error('Duplicate prop name.')
  const useReactNode = properties.some(({ type }) => type === 'ReactNode')
  const displayProperty = properties.find(({ key, type }) => key === 'children' && type === 'ReactNode')
    ?? properties.find(({ key, type }) => key === 'title' && type === 'string')
  const definition = properties.length
    ? 'type ' + name + 'Props = {\n' + properties.map(({ key, optional, type }) => '  ' + key + (optional ? '?' : '') + ': ' + type).join('\n') + '\n}\n\n'
    : ''
  const argument = properties.length ? (displayProperty ? 'props' : '_props') + ': ' + name + 'Props' : ''
  return (useReactNode ? "import type { ReactNode } from 'react'\n\n" : '') + definition +
    'export default function ' + name + '(' + argument + ') {\n  return <div>' +
    (displayProperty ? '{props.' + displayProperty.key + '}' : name) + '</div>\n}\n'
}, { example: 'WelcomeCard', secondaryLabel: 'Prop names and types (JSON)', secondaryExample: '{"title":"string","children?":"ReactNode"}', extension: 'tsx' })

function propertiesRead(input) {
  const result = Object.create(null)
  const lines = input.split(/\r\n|\n|\r/u)
  const decode = (value) => value.replace(/\\(?:u([\da-f]{4})|([^\r\n]))/giu, (_, hex, char) => {
    if (hex) return String.fromCharCode(Number.parseInt(hex, 16))
    if (char === 'u') throw new Error('Invalid Java Unicode escape.')
    return ({ t: '\t', r: '\r', n: '\n', f: '\f' })[char] ?? char
  })
  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i].replace(/^[ \t\f]+/u, '')
    if (!line || /^[#!]/u.test(line)) continue
    while (/([\\]+)$/u.exec(line)?.[1].length % 2 === 1) {
      line = line.slice(0, -1)
      if (i + 1 >= lines.length) break
      i += 1
      line += lines[i].replace(/^[ \t\f]+/u, '')
    }
    const split = /^(?:\\.|[^\\:= \t\f])*/u.exec(line)[0].length
    const key = decode(line.slice(0, split))
    const value = line.slice(split).replace(/^[ \t\f]*(?:[=:][ \t\f]*)?/u, '')
    result[key] = decode(value)
  }
  return result
}

function propertiesWrite(input) {
  const encode = (value) => value.replace(/[^\x21-\x7e]|[\\:=#!]/gu, (char) => {
    if (char === ' ') return '\\ '
    if (/^[\\:=#!]$/u.test(char)) return '\\' + char
    return char.split('').map((unit) => '\\u' + unit.charCodeAt(0).toString(16).padStart(4, '0')).join('')
  })
  return Object.entries(object(input)).map(([key, value]) => {
    if (typeof value !== 'string') throw new Error('Property values must be strings.')
    return encode(key) + '=' + encode(value)
  }).join('\n')
}

add(190, 'Java Properties Editor', 'Chỉnh sửa Java properties', 'Java properties 編集', (input, _, options = {}) => {
  return options.mode === 'JSON → properties' ? propertiesWrite(input) : format(propertiesRead(input))
}, {
  example: '# Profile\napp.name=日本\napp.region=Việt Nam',
  options: [{ key: 'mode', label: 'Direction', values: ['Properties → JSON', 'JSON → properties'] }]
})

function envRead(input) {
  const result = Object.create(null)
  const lines = input.split(/\r\n|\n|\r/u)
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim()
    if (!line || line.startsWith('#')) continue
    const match = /^(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*)$/u.exec(line)
    if (!match) throw new Error('Invalid environment entry on line ' + (i + 1) + '.')
    const [, key, raw] = match
    if (Object.hasOwn(result, key)) throw new Error('Duplicate variable on line ' + (i + 1) + '.')
    if (raw.startsWith('"')) {
      const token = /^("(?:[^"\\]|\\.)*")\s*(?:#.*)?$/u.exec(raw)?.[1]
      if (!token) throw new Error('Invalid quoted value on line ' + (i + 1) + '.')
      try {
        result[key] = JSON.parse(token)
      } catch {
        throw new Error('Invalid escape in quoted value on line ' + (i + 1) + '.')
      }
    } else if (raw.startsWith("'")) {
      const value = /^'([^']*)'\s*(?:#.*)?$/u.exec(raw)?.[1]
      if (value === undefined) throw new Error('Invalid quoted value on line ' + (i + 1) + '.')
      result[key] = value
    } else {
      result[key] = raw.split('#', 1)[0].trim()
    }
  }
  return result
}

function envWrite(input) {
  return Object.entries(object(input)).map(([name, value]) => {
    if (!/^[A-Za-z_]\w*$/u.test(name) || typeof value !== 'string') throw new Error('Use environment variable names and string values.')
    return name + '=' + JSON.stringify(value)
  }).join('\n')
}

const envSample = '# Demo config\nAPP_REGION="Việt Nam"\nAPP_MODE=local'
add(191, '.env File Editor', 'Chỉnh sửa tệp .env', '.env ファイル編集', (input, _, options = {}) => {
  return options.mode === 'JSON → .env' ? envWrite(input) : format(envRead(input))
}, {
  example: envSample,
  options: [{ key: 'mode', label: 'Direction', values: ['.env → JSON', 'JSON → .env'] }]
})

add(192, 'Java Stack Trace Formatter', 'Định dạng stack trace Java', 'Java スタックトレース整形', (input) => {
  return required(input, 'Stack trace').split(/\r?\n/u).map((line) => {
    const trimmed = line.trim()
    if (/^(?:at\s|\.\.\.\s+\d+\s+more)/u.test(trimmed)) return '\t' + trimmed.replace(/^at\s+/u, 'at ')
    if (/^Suppressed:/u.test(trimmed)) return '\t' + trimmed
    return trimmed
  }).join('\n')
}, { example: 'java.lang.IllegalArgumentException: Dữ liệu sai\n   at com.example.Main.main(Main.java:10)' })

function logLines(input) {
  if (input.length > 2_000_000) throw new Error('The log text limit is 2 million characters.')
  return input.replace(/\r\n|\r/gu, '\n').split('\n')
}

add(193, 'Log File Viewer', 'Xem nội dung log', 'ログファイル表示', (input) => {
  const lines = logLines(input)
  const width = String(lines.length).length
  return lines.map((line, index) => String(index + 1).padStart(width) + ' │ ' + line).join('\n')
}, { example: 'INFO Khởi động\nWARN 設定の確認\nINFO Sẵn sàng', extension: 'txt' })

add(194, 'Log File Filter', 'Lọc dòng log', 'ログ行フィルター', (input, secondary, options = {}) => {
  const term = required(secondary ?? '', 'Filter text')
  const exact = options.case === 'Sensitive'
  return logLines(input).filter((line) => exact ? line.includes(term) : line.toLowerCase().includes(term.toLowerCase())).join('\n')
}, {
  example: 'INFO Khởi động\nWARN 設定の確認\nINFO Sẵn sàng',
  secondaryLabel: 'Filter text',
  secondaryExample: 'WARN',
  options: [{ key: 'case', label: 'Letter case', values: ['Insensitive', 'Sensitive'] }]
})

add(195, 'Git Command Generator', 'Tạo lệnh Git', 'Git コマンド生成', (input, secondary, options = {}) => {
  const action = options.action ?? 'Status'
  if (action === 'Status') return 'git status --short --branch'
  if (action === 'Log') return 'git log --oneline --graph --decorate --all'
  if (action === 'Diff') return 'git diff --' + (input.trim() ? ' ' + quoteShell(input.trim()) : '')
  if (action === 'Branch') {
    const branch = required(input, 'Branch')
    if (!/^[a-zA-Z0-9][\w./-]*$/u.test(branch) || branch.includes('..') || branch.includes('//') || branch.split('/').some((part) => !part || part.startsWith('.') || part.endsWith('.') || part.endsWith('.lock'))) {
      throw new Error('Invalid Git branch name.')
    }
    return 'git branch -- ' + quoteShell(branch)
  }
  throw new Error('Select an available Git task.')
}, {
  example: 'feature/tool-catalog',
  options: [{ key: 'action', label: 'Git task', values: ['Status', 'Log', 'Diff', 'Branch'] }]
})

function containerImage(input) {
  const image = required(input, 'Container image')
  if (image.length > 200 || !/^(?:(?:[a-z\d][a-z\d.\-]*)(?::\d{1,5})?\/)?(?:[a-z\d][a-z\d._-]*\/)*[a-z\d][a-z\d._-]*(?::[\w][\w.-]*)?(?:@sha256:[a-f\d]{64})?$/u.test(image)) {
    throw new Error('Invalid container image reference.')
  }
  return image
}

function portNumber(input) {
  const value = Number(input)
  if (!/^\d{1,5}$/u.test(String(input)) || value < 1 || value > 65535) throw new Error('Enter an integer port between 1 and 65535.')
  return value
}

add(196, 'Dockerfile Generator', 'Tạo Dockerfile', 'Dockerfile 生成', (input, secondary) => {
  const image = containerImage(input)
  const config = secondary?.trim() ? object(secondary) : {}
  const workdir = config.workdir ?? '/app'
  if (typeof workdir !== 'string' || !/^\/[\w./-]*$/u.test(workdir) || workdir.split('/').includes('..')) throw new Error('Enter an absolute WORKDIR without spaces.')
  const lines = ['FROM ' + image, 'WORKDIR ' + workdir, 'COPY . .']
  if (config.port !== undefined) lines.push('EXPOSE ' + portNumber(config.port))
  if (config.command !== undefined) {
    if (!Array.isArray(config.command) || !config.command.length || config.command.some((item) => typeof item !== 'string')) throw new Error('Enter a command as a nonempty array of strings.')
    lines.push('CMD ' + JSON.stringify(config.command))
  }
  return lines.join('\n') + '\n'
}, { example: 'node:24-alpine', secondaryLabel: 'Build options (JSON)', secondaryExample: '{"workdir":"/app","port":3000,"command":["node","server.js"]}' })

add(197, 'Docker Compose Generator', 'Tạo Docker Compose', 'Docker Compose 生成', (input, secondary) => {
  const image = containerImage(input)
  const config = secondary?.trim() ? object(secondary) : {}
  const service = config.service ?? 'app'
  if (typeof service !== 'string' || !/^[a-z][\da-z_-]{0,62}$/u.test(service)) throw new Error('Invalid Compose service name.')
  const lines = ['services:', '  ' + service + ':', '    image: ' + JSON.stringify(image)]
  if (config.containerPort !== undefined || config.hostPort !== undefined) {
    const container = portNumber(config.containerPort)
    const host = portNumber(config.hostPort ?? container)
    lines.push('    ports:', '      - "' + host + ':' + container + '"')
  }
  return lines.join('\n') + '\n'
}, { example: 'nginx:alpine', secondaryLabel: 'Service options (JSON)', secondaryExample: '{"service":"web","containerPort":80,"hostPort":8080}', extension: 'yaml' })

add(198, 'Kubernetes YAML Generator', 'Tạo YAML Kubernetes', 'Kubernetes YAML 生成', (input, secondary) => {
  const image = containerImage(input)
  const config = secondary?.trim() ? object(secondary) : {}
  const name = config.name ?? 'app'
  if (typeof name !== 'string' || !/^[a-z](?:[a-z\d-]{0,61}[a-z\d])?$/u.test(name)) throw new Error('Invalid Kubernetes workload name.')
  const replicas = config.replicas ?? 1
  if (!Number.isInteger(replicas) || replicas < 0 || replicas > 100) throw new Error('Use an integer replica count between 0 and 100.')
  const lines = [
    'apiVersion: apps/v1', 'kind: Deployment', 'metadata:', '  name: ' + name,
    'spec:', '  replicas: ' + replicas, '  selector:', '    matchLabels:', '      app: ' + name,
    '  template:', '    metadata:', '      labels:', '        app: ' + name,
    '    spec:', '      containers:', '        - name: ' + name,
    '          image: ' + JSON.stringify(image)
  ]
  if (config.containerPort !== undefined) lines.push('          ports:', '            - containerPort: ' + portNumber(config.containerPort))
  return lines.join('\n') + '\n'
}, { example: 'nginx:alpine', secondaryLabel: 'Deployment options (JSON)', secondaryExample: '{"name":"web","replicas":2,"containerPort":80}', extension: 'yaml' })

add(200, 'Nginx Config Generator', 'Tạo cấu hình Nginx', 'Nginx 設定生成', (input, secondary) => {
  const upstream = webUrl(input)
  const domain = required(secondary ?? '', 'Server name').toLowerCase()
  if (!/^[a-z\d](?:[a-z\d.-]*[a-z\d])?$/u.test(domain) || domain.includes('..')) throw new Error('Invalid server name.')
  if (upstream.pathname !== '/' || upstream.search || upstream.hash || !/^[a-z\d.\-:[\]]+$/iu.test(upstream.host)) throw new Error('Enter an upstream origin such as http://127.0.0.1:3000.')
  return [
    'server {', '    listen 80;', '    server_name ' + domain + ';', '', '    location / {',
    '        proxy_pass ' + upstream.origin + ';',
    '        proxy_set_header Host $host;', '        proxy_set_header X-Real-IP $remote_addr;',
    '        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;',
    '        proxy_set_header X-Forwarded-Proto $scheme;', '    }', '}'
  ].join('\n') + '\n'
}, { example: 'http://127.0.0.1:3000', secondaryLabel: 'Server name', secondaryExample: 'app.example.com', extension: 'conf' })

add(201, 'Chmod Calculator', 'Tính quyền chmod', 'chmod 権限計算', (input) => {
  const permissions = input.trim()
  if (/^[0-7]{3,4}$/u.test(permissions)) {
    const padded = permissions.padStart(4, '0')
    const special = Number(padded[0])
    const modes = [...padded.slice(1)].map((digit, i) => {
      const bit = Number(digit)
      const execute = Boolean(bit & 1)
      const override = Boolean(special & (4 >> i))
      return (bit & 4 ? 'r' : '-') + (bit & 2 ? 'w' : '-') +
        (override ? (i === 2 ? (execute ? 't' : 'T') : (execute ? 's' : 'S')) : (execute ? 'x' : '-'))
    })
    return padded + ' ' + modes.join('')
  }
  const symbolic = /^([r-][w-][xsS-])([r-][w-][xsS-])([r-][w-][xtT-])$/u.exec(permissions)
  if (!symbolic) throw new Error('Enter octal permissions or a symbolic mode such as rwxr-xr-x.')
  let special = 0
  const values = symbolic.slice(1).map((triple, i) => {
    if (/[sStT]/u.test(triple[2])) special |= 4 >> i
    return (triple[0] === 'r' ? 4 : 0) + (triple[1] === 'w' ? 2 : 0) + (/[xst]/u.test(triple[2]) ? 1 : 0)
  })
  return String(special) + values.join('') + ' ' + permissions
}, { example: '4755' })

function versionParts(input) {
  const found = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([\da-z-]+(?:\.[\da-z-]+)*))?(?:\+([\da-z-]+(?:\.[\da-z-]+)*))?$/iu.exec(input.trim())
  if (!found || found[4]?.split('.').some((part) => /^0\d+$/u.test(part))) throw new Error('Enter a Semantic Version such as 1.2.3-beta.1.')
  return { release: found.slice(1, 4).map(BigInt), pre: found[4]?.split('.') ?? [] }
}

function compare(left, right) {
  return left === right ? 0 : (left < right ? -1 : 1)
}

function semverCompare(left, right) {
  for (let i = 0; i < 3; i += 1) {
    const result = compare(left.release[i], right.release[i])
    if (result) return result
  }
  if (!left.pre.length || !right.pre.length) return compare(right.pre.length > 0, left.pre.length > 0)
  for (let i = 0; i < Math.min(left.pre.length, right.pre.length); i += 1) {
    const a = left.pre[i]
    const b = right.pre[i]
    const numericA = /^\d+$/u.test(a)
    const numericB = /^\d+$/u.test(b)
    const result = numericA && numericB ? compare(BigInt(a), BigInt(b)) : numericA !== numericB ? compare(numericB, numericA) : compare(a, b)
    if (result) return result
  }
  return compare(left.pre.length, right.pre.length)
}

add(202, 'Semantic Version Calculator', 'Tính phiên bản SemVer', 'セマンティックバージョン計算', (input, secondary, options = {}) => {
  const left = versionParts(input)
  const action = options.action ?? 'Compare'
  if (action === 'Compare') {
    const right = versionParts(secondary ?? '')
    return input.trim() + ({ '-1': ' < ', '0': ' = ', '1': ' > ' })[semverCompare(left, right)] + secondary.trim()
  }
  const index = ['Major', 'Minor', 'Patch'].indexOf(action)
  if (index === -1) throw new Error('Invalid SemVer action.')
  return left.release.map((part, i) => i < index ? part : i === index ? part + 1n : 0n).join('.')
}, {
  example: '1.2.3-beta.2',
  secondaryLabel: 'Other version for comparison',
  secondaryExample: '1.2.3-beta.10',
  options: [{ key: 'action', label: 'Action', values: ['Compare', 'Major', 'Minor', 'Patch'] }]
})

const ignoreTemplates = {
  Node: ['node_modules/', 'dist/', '.next/', 'coverage/', 'npm-debug.log*'],
  Java: ['target/', 'build/', '.gradle/', '*.class'],
  Python: ['__pycache__/', '*.py[cod]', '.venv/', '.pytest_cache/', 'dist/', 'build/'],
  Windows: ['Thumbs.db', 'Desktop.ini'],
  macOS: ['.DS_Store', '._*'],
  VisualStudio: ['.vs/', '[Bb]in/', '[Oo]bj/', '*.user']
}

add(203, '.gitignore Generator', 'Tạo .gitignore', '.gitignore 生成', (input) => {
  const templates = required(input, 'Templates').split(/[,\s]+/u)
  const lines = ['.env', '.env.*', '!.env.example']
  for (const template of templates) {
    if (!Object.hasOwn(ignoreTemplates, template)) throw new Error('Available templates: ' + Object.keys(ignoreTemplates).join(', ') + '.')
    lines.push(...ignoreTemplates[template])
  }
  return [...new Set(lines)].join('\n') + '\n'
}, { example: 'Node, Windows, macOS' })

add(204, 'Environment Variable Comparison', 'So sánh biến môi trường', '環境変数比較', (input, secondary) => {
  const first = envRead(input)
  const second = envRead(secondary ?? '')
  const result = { added: [], removed: [], changed: [], unchanged: [] }
  for (const name of [...new Set([...Object.keys(first), ...Object.keys(second)])].sort()) {
    if (!Object.hasOwn(first, name)) result.added.push(name)
    else if (!Object.hasOwn(second, name)) result.removed.push(name)
    else if (first[name] !== second[name]) result.changed.push(name)
    else result.unchanged.push(name)
  }
  return format(result)
}, { example: envSample, secondaryLabel: 'Other environment', secondaryExample: 'APP_REGION="日本"\nAPP_VERSION=2', extension: 'json' })

const MAX_FILE_BYTES = 8 * 1024 * 1024
function checkFiles(files, count) {
  if (files.length !== count) throw new Error('Select ' + count + (count === 1 ? ' file.' : ' files.'))
  if (files.some((file) => file.size > MAX_FILE_BYTES)) throw new Error('Each file must be 8 MiB or smaller.')
}

function fileOnly() {
  throw new Error('Choose a file to use this tool.')
}

const sizeUnits = {
  B: 1, kB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, PB: 1e15,
  KiB: 2 ** 10, MiB: 2 ** 20, GiB: 2 ** 30, TiB: 2 ** 40, PiB: 2 ** 50
}

add(242, 'File Checksum Calculator', 'Tính checksum tệp', 'ファイルチェックサム計算', fileOnly, {
  fileMode: 'single',
  options: [{ key: 'hash', label: 'Algorithm', values: ['SHA-256', 'SHA-384', 'SHA-512'] }],
  async runFiles(files, options = {}) {
    checkFiles(files, 1)
    const hash = options.hash ?? 'SHA-256'
    if (!['SHA-256', 'SHA-384', 'SHA-512'].includes(hash)) throw new Error('Unsupported checksum algorithm.')
    if (!globalThis.crypto?.subtle) throw new Error('Use HTTPS or localhost to calculate a checksum.')
    const result = await globalThis.crypto.subtle.digest(hash, await files[0].arrayBuffer())
    return Array.from(new Uint8Array(result), (byte) => byte.toString(16).padStart(2, '0')).join('')
  }
})

add(243, 'File Size Converter', 'Đổi đơn vị dung lượng tệp', 'ファイルサイズ単位変換', (input, _, options = {}) => {
  const amount = input.trim()
  const from = options.from ?? 'MiB'
  const to = options.to ?? 'MB'
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/u.test(amount) || !Object.hasOwn(sizeUnits, from) || !Object.hasOwn(sizeUnits, to)) {
    throw new Error('Use a nonnegative decimal number and select valid units.')
  }
  const value = Number(amount) * sizeUnits[from] / sizeUnits[to]
  if (!Number.isFinite(value)) throw new Error('The size is too large.')
  return Number(value.toPrecision(15)) + ' ' + to
}, {
  example: '25',
  options: [
    { key: 'from', label: 'From', values: ['MiB', ...Object.keys(sizeUnits).filter((key) => key !== 'MiB')] },
    { key: 'to', label: 'To', values: ['MB', ...Object.keys(sizeUnits).filter((key) => key !== 'MB')] }
  ]
})

add(244, 'File Metadata Viewer', 'Xem siêu dữ liệu tệp', 'ファイルメタデータ表示', fileOnly, {
  fileMode: 'single', extension: 'json',
  runFiles(files) {
    checkFiles(files, 1)
    const { name, size, type, lastModified } = files[0]
    return format({
      name, sizeBytes: size, mimeTypeReportedByBrowser: type || null,
      lastModifiedUtc: Number.isFinite(lastModified) ? new Date(lastModified).toISOString() : null
    })
  }
})

add(245, 'File Comparison', 'So sánh hai tệp', 'ファイル比較', fileOnly, {
  fileMode: 'pair', extension: 'json',
  async runFiles(files) {
    checkFiles(files, 2)
    const [left, right] = await Promise.all(files.map(async (file) => new Uint8Array(await file.arrayBuffer())))
    const commonLength = Math.min(left.length, right.length)
    let offset = 0
    while (offset < commonLength && left[offset] === right[offset]) offset += 1
    const identical = offset === commonLength && left.length === right.length
    return format({ identical, leftSizeBytes: left.length, rightSizeBytes: right.length, firstDifferentByteOffset: identical ? null : offset })
  }
})

function imageDownload(output) {
  const match = /^(data:)(image\/(?:png|jpeg|webp));base64,([\w+/=]+)$/u.exec(output)
  if (!match) throw new Error('There is no downloadable image.')
  return new Blob([Uint8Array.from(atob(match[3]), (value) => value.charCodeAt(0))], { type: match[2] })
}

function imageDimensions(bytes) {
  const data = new DataView(bytes.buffer)
  const isPng = bytes.length >= 33 && bytes[0] === 137 && data.getUint32(1) === 0x504e470d &&
    data.getUint32(4) === 0x0d0a1a0a && data.getUint32(8) === 13 && data.getUint32(12) === 0x49484452
  if (isPng) {
    return { width: data.getUint32(16), height: data.getUint32(20), type: 'image/png' }
  }
  if (bytes.length < 4 || data.getUint16(0) !== 0xffd8) throw new Error('Select a valid PNG or JPEG image.')
  for (let offset = 2; offset + 3 < bytes.length;) {
    if (bytes[offset] !== 255) break
    while (bytes[offset] === 255) offset += 1
    const marker = bytes[offset]
    offset += 1
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue
    if (offset + 1 >= bytes.length || marker === 0xd9 || marker === 0xda) break
    const size = data.getUint16(offset)
    if (size < 2 || offset + size > bytes.length) break
    const sizeMarker = (marker >= 0xc0 && marker <= 0xcf) && ![0xc4, 0xc8, 0xcc].includes(marker)
    if (sizeMarker && size >= 8) return { width: data.getUint16(offset + 5), height: data.getUint16(offset + 3), type: 'image/jpeg' }
    offset += size
  }
  throw new Error('Invalid JPEG image.')
}

function qualityValue(input) {
  const quality = Number(input ?? '0.75')
  if (!Number.isFinite(quality) || quality <= 0 || quality > 1) throw new Error('Invalid image quality.')
  return quality
}

async function transformImage(files, { type, sourceType, maxWidth, quality }) {
  checkFiles(files, 1)
  const bytes = new Uint8Array(await files[0].arrayBuffer())
  const dimensions = imageDimensions(bytes)
  if (sourceType && dimensions.type !== sourceType) throw new Error('Select a file in the source format.')
  if (!dimensions.width || !dimensions.height || dimensions.width * dimensions.height > 16_000_000) {
    throw new Error('The source image must contain 16 million pixels or fewer.')
  }
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') throw new Error('This tool requires browser Canvas support.')
  const bitmap = await createImageBitmap(new Blob([bytes], { type: dimensions.type }))
  try {
    const ratio = maxWidth ? Math.min(1, maxWidth / bitmap.width) : 1
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Browser Canvas is unavailable.')
    if (type === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const output = canvas.toDataURL(type, quality)
    if (!output.startsWith('data:' + type + ';base64,')) throw new Error('This browser cannot encode the requested image format.')
    if (output.length > Math.ceil(MAX_FILE_BYTES / 3) * 4 + 32) throw new Error('The result exceeds 8 MiB. Select a smaller image or a more compact format.')
    return output
  } finally {
    bitmap.close()
  }
}

const imageQuality = { key: 'quality', label: 'Image quality', values: ['0.75', '0.50', '0.65', '0.85', '0.95'] }
const imageMode = { fileMode: 'single', accept: 'image/png,image/jpeg', download: imageDownload }
add(206, 'Image Compressor', 'Nén ảnh sang JPEG', 'JPEG 画像圧縮', fileOnly, {
  ...imageMode, extension: 'jpg', options: [imageQuality],
  runFiles: (files, options = {}) => transformImage(files, { type: 'image/jpeg', quality: qualityValue(options.quality) })
})
add(207, 'Image Resizer', 'Đổi kích thước ảnh', '画像リサイズ', fileOnly, {
  ...imageMode, extension: 'png',
  options: [{ key: 'width', label: 'Maximum width in pixels', values: ['800', '320', '640', '1024', '1920', '2560'] }],
  runFiles(files, options = {}) {
    const maxWidth = Number(options.width ?? 800)
    if (!Number.isInteger(maxWidth) || maxWidth < 1 || maxWidth > 2560) throw new Error('Width must be between 1 and 2,560 pixels.')
    return transformImage(files, { type: 'image/png', maxWidth })
  }
})
add(208, 'PNG to JPG', 'Đổi PNG sang JPG', 'PNG から JPG に変換', fileOnly, {
  ...imageMode, accept: 'image/png', extension: 'jpg', options: [imageQuality],
  runFiles: (files, options = {}) => transformImage(files, { sourceType: 'image/png', type: 'image/jpeg', quality: qualityValue(options.quality) })
})
add(209, 'JPG to PNG', 'Đổi JPG sang PNG', 'JPG から PNG に変換', fileOnly, {
  ...imageMode, accept: 'image/jpeg', extension: 'png',
  runFiles: (files) => transformImage(files, { sourceType: 'image/jpeg', type: 'image/png' })
})
add(210, 'Image to WebP', 'Đổi ảnh sang WebP', 'WebP 画像変換', fileOnly, {
  ...imageMode, extension: 'webp', options: [imageQuality],
  runFiles: (files, options = {}) => transformImage(files, { type: 'image/webp', quality: qualityValue(options.quality) })
})

function hslToRgb(h, s, l) {
  const saturation = s / 100
  const lightness = l / 100
  const a = saturation * Math.min(lightness, 1 - lightness)
  return [0, 8, 4].map((n) => {
    const k = (n + ((h % 360 + 360) % 360) / 30) % 12
    return Math.round((lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255)
  })
}

function rgbToHsl(rgb) {
  const [r, g, b] = rgb.map((part) => part / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const lightness = (min + max) / 2
  if (max === min) return [0, 0, lightness * 100]
  const delta = max - min
  const hue = (max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta) * 60
  return [(hue + 360) % 360, delta / (1 - Math.abs(2 * lightness - 1)) * 100, lightness * 100]
}

function asHex(rgb) {
  return '#' + rgb.map((part) => part.toString(16).padStart(2, '0')).join('')
}

function color(input) {
  const text = input.trim()
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/iu.exec(text)
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map((part) => part.repeat(2)).join('') : hex[1]
    return digits.match(/../gu).map((part) => Number.parseInt(part, 16))
  }
  const rgb = /^rgb\(\s*(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})\s*\)$/iu.exec(text)
  if (rgb && rgb.slice(1).map(Number).every((channel) => channel <= 255)) return rgb.slice(1).map(Number)
  const hsl = /^hsl\(\s*(-?\d{1,6}(?:\.\d+)?)\s*(?:deg)?(?:\s*,\s*|\s+)(\d{1,3}(?:\.\d+)?)%(?:\s*,\s*|\s+)(\d{1,3}(?:\.\d+)?)%\s*\)$/iu.exec(text)
  if (hsl && Number(hsl[2]) <= 100 && Number(hsl[3]) <= 100) return hslToRgb(...hsl.slice(1).map(Number))
  throw new Error('Enter an opaque HEX, RGB, or HSL color.')
}

function decimal(number, places) {
  return Number(number.toFixed(places))
}

add(215, 'HEX/RGB/HSL Converter', 'Đổi mã màu HEX, RGB và HSL', 'HEX・RGB・HSL 変換', (input) => {
  const rgb = color(input)
  const [h, s, l] = rgbToHsl(rgb).map((part) => decimal(part, 2))
  return asHex(rgb) + '\nrgb(' + rgb.join(', ') + ')\nhsl(' + h + 'deg ' + s + '% ' + l + '%)'
}, { example: '#3578bb' })

add(216, 'CSS Gradient Generator', 'Tạo gradient CSS', 'CSS グラデーション生成', (input, secondary) => {
  const stops = required(input, 'Colors').split(/\r?\n/u).map((item) => asHex(color(item)))
  if (stops.length < 2 || stops.length > 12) throw new Error('Enter 2–12 colors, one per line.')
  const angleText = secondary?.trim() || '90'
  const angle = Number(angleText)
  if (!/^-?\d+(?:\.\d+)?$/u.test(angleText) || !Number.isFinite(angle) || angle < -360 || angle > 360) {
    throw new Error('Enter an angle between -360 and 360 degrees.')
  }
  return 'background: linear-gradient(' + angle + 'deg, ' + stops.join(', ') + ');'
}, { example: '#ffb86c\n#bd93f9', secondaryLabel: 'Angle in degrees', secondaryExample: '90', extension: 'css' })

add(217, 'CSS Box Shadow Generator', 'Tạo box-shadow CSS', 'CSS box-shadow 生成', (input, secondary) => {
  const parts = required(input, 'Pixel values').split(/\s+/u)
  const [x, y, blur, spread = 0] = parts.map(Number)
  if (parts.length < 3 || parts.length > 4 || parts.some((part) => !/^-?\d+(?:\.\d+)?$/u.test(part) || Math.abs(Number(part)) > 1000) || blur < 0) {
    throw new Error('Enter x, y, blur and optional spread, in pixels. Blur must be nonnegative.')
  }
  return 'box-shadow: ' + [x, y, blur, spread].map((part) => part + 'px').join(' ') + ' ' + asHex(color(secondary || '#000')) + ';'
}, { example: '0 4 12 0', secondaryLabel: 'Shadow color', secondaryExample: '#445566', extension: 'css' })

add(218, 'CSS Border Radius Generator', 'Tạo border-radius CSS', 'CSS border-radius 生成', (input) => {
  const groups = required(input, 'Border radius').split('/').map((group) => group.trim().split(/\s+/u))
  const valid = groups.length < 3 && groups.every((units) => units.length <= 4 && units.every((unit) => /^(?:0|\d+(?:\.\d+)?(?:px|%|rem|em))$/u.test(unit)))
  if (!valid) throw new Error('Enter one to four nonnegative CSS radii, with an optional / and second set for ellipses.')
  return 'border-radius: ' + groups.map((group) => group.join(' ')).join(' / ') + ';'
}, { example: '12px 30% 8px 0 / 1rem 16px', extension: 'css' })

add(219, 'Color Palette Generator', 'Tạo bảng màu', 'カラーパレット生成', (input, _, options = {}) => {
  const [h, s, l] = rgbToHsl(color(input))
  const choices = { Analogous: [-60, -30, 0, 30, 60], Complementary: [0, 180], Triadic: [0, 120, 240] }
  const offsets = choices[options.scheme ?? 'Analogous']
  if (!Array.isArray(offsets)) throw new Error('Invalid palette scheme.')
  return offsets.map((offset) => asHex(hslToRgb(h + offset, s, l))).join('\n')
}, { example: '#ee6655', options: [{ key: 'scheme', label: 'Palette scheme', values: ['Analogous', 'Complementary', 'Triadic'] }] })

function luminance(rgb) {
  const [red, green, blue] = rgb.map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

add(220, 'Color Contrast Checker', 'Kiểm tra độ tương phản màu', 'カラーコントラスト検証', (input, secondary) => {
  const left = luminance(color(input))
  const right = luminance(color(secondary ?? ''))
  const ratio = (Math.max(left, right) + 0.05) / (Math.min(left, right) + 0.05)
  return format({
    ratio: decimal(ratio, 4) + ':1',
    normalTextAA: ratio >= 4.5, largeTextAA: ratio >= 3,
    normalTextAAA: ratio >= 7, largeTextAAA: ratio >= 4.5,
    nonTextAA: ratio >= 3
  })
}, { example: '#123456', secondaryLabel: 'Background color', secondaryExample: '#ffffff', extension: 'json' })

function escapeHtml(value) {
  return value.replace(/[&<>"']/gu, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
}

function markdownInline(input) {
  return input.split(/(`[^`]+?`)/u).map((piece) => {
    if (piece[0] === '`' && piece.at(-1) === '`') return '<code>' + escapeHtml(piece.slice(1, -1)) + '</code>'
    return escapeHtml(piece).replace(/\*\*([^*]+)\*\*/gu, '<strong>$1</strong>').replace(/\*([^*]+)\*/gu, '<em>$1</em>')
  }).join('')
}

add(226, 'Markdown to HTML', 'Đổi Markdown cơ bản sang HTML', '基本 Markdown から HTML に変換', (input) => {
  if (input.length > 250_000) throw new Error('Markdown input exceeds the 250,000-character limit.')
  const output = []
  let paragraph = []
  let list = []
  let fence = null
  function flush() {
    if (paragraph.length) output.push('<p>' + markdownInline(paragraph.join('\n')) + '</p>')
    if (list.length) output.push('<ul>\n' + list.map((item) => '<li>' + markdownInline(item) + '</li>').join('\n') + '\n</ul>')
    paragraph = []
    list = []
  }
  for (const line of input.split(/\r\n|\n|\r/u)) {
    if (fence !== null) {
      if (/^```\s*$/u.test(line)) {
        output.push('<pre><code>' + escapeHtml(fence.join('\n')) + '</code></pre>')
        fence = null
      } else fence.push(line)
      continue
    }
    const heading = /^(#{1,6})\s+(.+)$/u.exec(line)
    const bullet = /^[-*+]\s+(.+)$/u.exec(line)
    if (/^```[\w-]*\s*$/u.test(line)) {
      flush()
      fence = []
    } else if (heading) {
      flush()
      const level = heading[1].length
      output.push('<h' + level + '>' + markdownInline(heading[2]) + '</h' + level + '>')
    } else if (bullet) {
      if (paragraph.length) flush()
      list.push(bullet[1])
    } else if (!line.trim()) {
      flush()
    } else {
      if (list.length) flush()
      paragraph.push(line)
    }
  }
  if (fence !== null) throw new Error('Close the fenced code block.')
  flush()
  return output.join('\n')
}, { example: '# DevToolBox\n\n**Việt Nam** và *日本*.\n\n- JSON\n- CSS\n\n```html\n<strong>Ví dụ</strong>\n```', extension: 'html' })

function oneLine(value, label) {
  if (typeof value !== 'string' || value.length > 200 || /[\r\n]/u.test(value)) throw new Error('Enter a single line for ' + label + '.')
  return required(value, label)
}

function markdownText(input) {
  return input.replace(/[\\`*_[\]<>#]/gu, '\\$&')
}

add(228, 'README Generator', 'Tạo tệp README', 'README 生成', (input) => {
  const config = object(input)
  const title = oneLine(config.name, 'project name')
  const fields = [['description', ''], ['installation', 'Installation'], ['usage', 'Usage'], ['license', 'License']]
  const sections = ['# ' + markdownText(title)]
  for (const [key, heading] of fields) {
    if (config[key] === undefined) continue
    if (typeof config[key] !== 'string') throw new Error(key + ' must be a string.')
    if (config[key].trim()) sections.push((heading ? '## ' + heading + '\n\n' : '') + config[key].trim())
  }
  return sections.join('\n\n') + '\n'
}, { example: '{"name":"DevToolBox","description":"Công cụ cho developer","installation":"npm ci","usage":"npm run dev","license":"MIT"}', extension: 'md' })

add(229, 'API Documentation Generator', 'Tạo tài liệu API', 'API ドキュメント生成', (input) => {
  const config = object(input)
  if (!Array.isArray(config.endpoints) || config.endpoints.length > 100) throw new Error('Provide endpoints as an array with up to 100 entries.')
  const doc = ['# ' + markdownText(oneLine(config.title, 'title'))]
  const paths = new Set()
  for (const endpoint of config.endpoints) {
    if (!endpoint || !['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'].includes(endpoint.method)) throw new Error('Each endpoint needs a valid HTTP method.')
    const path = oneLine(endpoint.path, 'path')
    if (!path.startsWith('/') || /[`\s]/u.test(path)) throw new Error('Endpoint paths must begin with / and contain no spaces or backticks.')
    const label = endpoint.method + ' ' + path
    if (paths.has(label)) throw new Error('Duplicate endpoint.')
    paths.add(label)
    doc.push('## `' + label + '`')
    if (endpoint.summary) doc.push(markdownText(oneLine(endpoint.summary, 'summary')))
    if (endpoint.responses !== undefined) {
      if (!endpoint.responses || typeof endpoint.responses !== 'object' || Array.isArray(endpoint.responses)) throw new Error('Responses must be an object keyed by status code.')
      const responses = Object.entries(endpoint.responses).map(([status, term]) => {
        if (!/^[1-5]\d{2}$/u.test(status)) throw new Error('Invalid response status.')
        return '- `' + status + '` — ' + markdownText(oneLine(term, 'response description'))
      })
      if (responses.length) doc.push(responses.join('\n'))
    }
  }
  return doc.join('\n\n') + '\n'
}, { example: '{"title":"Items API","endpoints":[{"method":"GET","path":"/items","summary":"Trả về danh sách","responses":{"200":"OK","404":"Không tìm thấy"}}]}', extension: 'md' })

add(230, 'Changelog Generator', 'Tạo changelog', '変更履歴生成', (input) => {
  const config = object(input)
  const version = oneLine(config.version, 'version')
  versionParts(version)
  const date = config.date ? oneLine(config.date, 'date') : ''
  if (date && (!/^\d{4}-\d{2}-\d{2}$/u.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) {
    throw new Error('Use a valid YYYY-MM-DD release date.')
  }
  const groups = ['Added', 'Changed', 'Deprecated', 'Removed', 'Fixed', 'Security']
  const parts = ['# Changelog', '## [' + version + ']' + (date ? ' - ' + date : '')]
  for (const group of groups) {
    const changes = config[group.toLowerCase()]
    if (changes === undefined) continue
    if (!Array.isArray(changes)) throw new Error(group + ' must be an array.')
    if (changes.length) parts.push('### ' + group + '\n\n' + changes.map((item) => '- ' + markdownText(oneLine(item, group))).join('\n'))
  }
  if (parts.length === 2) throw new Error('Enter at least one change.')
  return parts.join('\n\n') + '\n'
}, { example: '{"version":"1.2.0","date":"2026-12-16","added":["Tìm công cụ"],"fixed":["Sửa chế độ tối"]}', extension: 'md' })

add(231, 'Project Structure Generator', 'Tạo cây thư mục dự án', 'プロジェクト構成生成', (input) => {
  const root = new Map()
  for (const line of required(input, 'Paths').split(/\r?\n/u)) {
    const parts = line.trim().split('/')
    if (parts.length > 24 || parts.some((segment) => !segment || segment === '.' || segment === '..' || /[\\\u0000-\u001f]/u.test(segment))) {
      throw new Error('Enter relative paths with up to 24 levels, one per line.')
    }
    let directory = root
    for (const part of parts) {
      if (!directory.has(part)) directory.set(part, new Map())
      directory = directory.get(part)
    }
  }
  const lines = ['.']
  function tree(directory, prefix) {
    const nodes = [...directory.keys()].sort((a, b) => a.localeCompare(b))
    for (const [i, name] of nodes.entries()) {
      const last = i === nodes.length - 1
      lines.push(prefix + (last ? '└── ' : '├── ') + name)
      tree(directory.get(name), prefix + (last ? '    ' : '│   '))
    }
  }
  tree(root, '')
  return lines.join('\n')
}, { example: 'src/index.ts\nsrc/modules/日本.ts\ntests/index.test.ts\nREADME.md' })

add(232, 'Technical Design Template', 'Mẫu thiết kế kỹ thuật', '技術設計テンプレート', (input) => {
  const config = object(input)
  const sections = ['overview', 'scope', 'architecture', 'data', 'security', 'testing', 'deployment', 'risks']
  return ['# ' + markdownText(oneLine(config.title, 'title')), ...sections.map((section) => {
    const body = config[section]
    if (body !== undefined && typeof body !== 'string') throw new Error(section + ' must be a string.')
    return '## ' + section[0].toUpperCase() + section.slice(1) + '\n\n' + (body?.trim() || '')
  })].join('\n\n').trimEnd() + '\n'
}, { example: '{"title":"Thiết kế DevToolBox","overview":"Công cụ chạy trên trình duyệt","architecture":"Tool Registry + Web UI"}', extension: 'md' })

export const tools = descriptors.sort((left, right) => left.id - right.id)
