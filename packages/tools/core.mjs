import { stringify as stringifyYaml } from 'yaml'

// Client-side transforms. Tool IDs match the product catalog.
const MAX_INPUT_LENGTH = 500_000
const SIMPLE_IDENTIFIER = /^[A-Za-z_][A-Za-z_0-9]{0,62}$/
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
const sampleJson = '{"name":"Tiếng Việt","language":"日本語","active":true}'
const sampleRows = '[{"id":1,"name":"Nguyễn"},{"id":2,"name":"田中"}]'
const sampleCsv = 'id,name\n1,Nguyễn\n2,田中'
const sampleText = 'Xin chào\nこんにちは\nXin chào'

function descriptor(id, en, vi, ja, run, example = '', metadata = {}) {
  return {
    id, en, vi, ja, example, ...metadata,
    run(input = '', secondary = metadata.secondaryExample ?? '', options = {}) {
      if (typeof input !== 'string' || typeof secondary !== 'string') {
        throw new Error('Dữ liệu nhập phải là văn bản.')
      }
      if (input.length > MAX_INPUT_LENGTH || secondary.length > MAX_INPUT_LENGTH) {
        throw new Error('Mỗi ô chỉ hỗ trợ tối đa 500.000 đơn vị mã UTF-16.')
      }
      return run(input, secondary, options)
    }
  }
}

function parseJson(input) {
  try {
    return JSON.parse(input, (_, value, context) => {
      if (typeof value !== 'number') return value
      if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) {
        throw new RangeError('Giá trị số JSON vượt phạm vi xử lý chính xác.')
      }
      if (value === 0 && context?.source && /[1-9]/u.test(context.source.split(/[eE]/u)[0])) {
        throw new RangeError('Giá trị số JSON quá nhỏ để biểu diễn.')
      }
      return value
    })
  } catch (error) {
    if (error instanceof RangeError) throw error
    throw new Error('JSON không hợp lệ. Hãy kiểm tra cú pháp và dấu ngoặc kép.')
  }
}

function jsonTokens(input) {
  try {
    JSON.parse(input)
  } catch {
    throw new Error('JSON không hợp lệ. Hãy kiểm tra cú pháp và dấu ngoặc kép.')
  }
  return input.match(/"(?:[^"\\]|\\.)*"|[{}\[\],:]|[^\x20\t\r\n{}\[\],:"]+/gu)
}

function formatJson(input, indent) {
  const tokens = jsonTokens(input)
  let depth = 0
  const output = []
  const padding = () => {
    if (depth > 100) throw new Error('Cấu trúc JSON vượt quá 100 cấp.')
    return '\n' + indent.repeat(depth)
  }
  function matchingBrackets(open, close) {
    return (open === '{' && close === '}') || (open === '[' && close === ']')
  }
  for (const [index, token] of tokens.entries()) {
    if (token === '{' || token === '[') {
      output.push(token)
      depth++
      if (!matchingBrackets(token, tokens[index + 1])) output.push(padding())
    } else if (token === '}' || token === ']') {
      depth--
      if (!matchingBrackets(tokens[index - 1], token)) output.push(padding())
      output.push(token)
    } else if (token === ',') {
      output.push(',', padding())
    } else {
      output.push(token === ':' ? ': ' : token)
    }
  }
  return output.join('')
}

function readRows(input) {
  const rows = parseJson(input)
  if (!Array.isArray(rows) || rows.length === 0 || rows.some(row => !row || typeof row !== 'object' || Array.isArray(row))) {
    throw new Error('Nhập mảng JSON chứa ít nhất một đối tượng.')
  }
  return rows
}

function lines(input) {
  return input === '' ? [] : input.split(/\r\n|\r|\n/)
}

function stableJson(value, depth = 0) {
  if (depth > 100) throw new Error('Cấu trúc JSON vượt quá 100 cấp.')
  if (Array.isArray(value)) return value.map(item => stableJson(item, depth + 1))
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stableJson(value[key], depth + 1)]))
  }
  return value
}

function diffLines(before, after) {
  const first = lines(before)
  const second = lines(after)
  if ((first.length + 1) * (second.length + 1) > 1_000_000) {
    throw new Error('Dữ liệu vượt giới hạn so sánh theo dòng.')
  }
  const width = second.length + 1
  const length = new Uint32Array((first.length + 1) * width)
  for (let row = first.length - 1; row >= 0; row--) {
    for (let column = second.length - 1; column >= 0; column--) {
      const at = row * width + column
      length[at] = first[row] === second[column]
        ? 1 + length[at + width + 1]
        : Math.max(length[at + width], length[at + 1])
    }
  }
  const result = []
  let row = 0
  let column = 0
  while (row < first.length || column < second.length) {
    const at = row * width + column
    if (row < first.length && column < second.length && first[row] === second[column]) {
      result.push('  ' + first[row++])
      column++
    } else if (row < first.length && (column === second.length || length[at + width] >= length[at + 1])) {
      result.push('- ' + first[row++])
    } else {
      result.push('+ ' + second[column++])
    }
  }
  return result.join('\n')
}

function parseCsv(input, delimiter = ',') {
  const source = input.replace(/^\uFEFF/, '')
  if (!source) throw new Error('CSV trống.')
  if (![',', ';', '\t', '|'].includes(delimiter)) throw new Error('Dấu phân cách không hợp lệ.')
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  let closedQuote = false
  let endedWithNewline = false
  for (let index = 0; index < source.length; index++) {
    const character = source[index]
    endedWithNewline = false
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') {
        field += '"'
        index++
      } else if (character === '"') {
        quoted = false
        closedQuote = true
      } else {
        field += character
      }
    } else if (character === delimiter || character === '\n' || character === '\r') {
      row.push(field)
      field = ''
      closedQuote = false
      if (character !== delimiter) {
        if (character === '\r' && source[index + 1] === '\n') index++
        rows.push(row)
        row = []
        endedWithNewline = true
      }
    } else if (character === '"' && field === '' && !closedQuote) {
      quoted = true
    } else if (character === '"' || closedQuote) {
      throw new Error('Dấu ngoặc kép trong CSV không hợp lệ.')
    } else {
      field += character
    }
  }
  if (quoted) throw new Error('CSV chứa ô chưa đóng dấu ngoặc kép.')
  if (!endedWithNewline) {
    row.push(field)
    rows.push(row)
  }
  const size = rows[0].length
  if (rows.some(cells => cells.length !== size)) throw new Error('Số cột không nhất quán giữa các dòng CSV.')
  return rows
}

function stringifyCsv(rows, delimiter = ',') {
  if (![',', ';', '\t', '|'].includes(delimiter)) throw new Error('Dấu phân cách không hợp lệ.')
  return rows.map(row => row.map(value => {
    let field = value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value)
    // Prefix potentially executable spreadsheet formulas. Numeric values remain numeric.
    if (typeof value === 'string' && /^(?:[\t\r\n]|[\s\uFEFF]*[=+\-@＝＋－＠])/u.test(field)) field = "'" + field
    return field.includes(delimiter) || /["\r\n]/u.test(field) || field === ''
      ? '"' + field.replaceAll('"', '""') + '"' : field
  }).join(delimiter)).join('\r\n')
}

function csvObjects(input) {
  const [header, ...rows] = parseCsv(input)
  if (header.some(column => !column.trim()) || new Set(header).size !== header.length) {
    throw new Error('Tên cột phải có giá trị và không trùng lặp.')
  }
  if (rows.length === 0) throw new Error('CSV phải có ít nhất một dòng dữ liệu.')
  return rows.map(row => Object.fromEntries(header.map((column, index) => [column, row[index]])))
}

function sqlName(input) {
  if (!SIMPLE_IDENTIFIER.test(input)) throw new Error('Tên SQL phải bắt đầu bằng chữ hoặc dấu gạch dưới, dài tối đa 63 ký tự ASCII, chỉ chứa chữ, số hoặc dấu gạch dưới.')
  return '"' + input + '"'
}

function sqlLiteral(value) {
  if (value === null) return 'NULL'
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE'
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value !== 'string' || value.includes('\0')) throw new Error('SQL chỉ hỗ trợ số hữu hạn, chuỗi không có NUL, boolean và null.')
  // PostgreSQL escape strings provide stable behavior with any standard_conforming_strings setting.
  return "E'" + value.replaceAll('\\', '\\\\').replaceAll("'", "''") + "'"
}

function requireSqlRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record) || Object.keys(record).length === 0) {
    throw new Error('Nhập một đối tượng JSON có ít nhất một cột.')
  }
  return Object.entries(record)
}

function sqlInsert(rows, table) {
  const tableName = sqlName(table.trim())
  return rows.map(row => {
    const entries = requireSqlRecord(row)
    const names = entries.map(([key]) => sqlName(key)).join(', ')
    const values = entries.map(([, value]) => sqlLiteral(value)).join(', ')
    return 'INSERT INTO ' + tableName + ' (' + names + ') VALUES (' + values + ');'
  }).join('\n')
}

function sqlWhere(record) {
  return requireSqlRecord(record).map(([key, value]) => sqlName(key) + (value === null ? ' IS NULL' : ' = ' + sqlLiteral(value))).join(' AND ')
}

function splitWords(input) {
  return input.normalize('NFC')
    .replace(/([\p{Ll}\p{Nd}])([\p{Lu}])/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .match(/[\p{L}\p{M}\p{N}]+/gu)?.map(word => word.toLowerCase()) ?? []
}

function upperFirst(word) {
  const [first = '', ...rest] = [...word]
  return first.toUpperCase() + rest.join('')
}

function textEncode(input) {
  if (typeof input.isWellFormed === 'function' && !input.isWellFormed()) {
    throw new Error('Văn bản chứa mã Unicode không hợp lệ.')
  }
  return encoder.encode(input)
}

function decodeUtf8(bytes) {
  try {
    return decoder.decode(bytes)
  } catch {
    throw new Error('Dữ liệu không phải chuỗi byte UTF-8 hợp lệ.')
  }
}

function encodeBase64(bytes) {
  const parts = []
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    parts.push(String.fromCharCode(...bytes.subarray(offset, offset + 8192)))
  }
  return btoa(parts.join(''))
}

function decodeBase64(input) {
  const clean = input.replace(/[\t\r\n ]/gu, '')
  if (!/^(?:[a-zA-Z0-9+/]{4})*(?:[a-zA-Z0-9+/]{2}==|[a-zA-Z0-9+/]{3}=)?$/u.test(clean)) {
    throw new Error('Base64 chuẩn cần bảng chữ cái RFC 4648 và dấu đệm phù hợp.')
  }
  const decoded = Uint8Array.from(atob(clean), character => character.charCodeAt(0))
  if (encodeBase64(decoded) !== clean) throw new Error('Base64 chứa bit đệm không hợp lệ.')
  return decoded
}

function htmlEncode(input) {
  const escape = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
  return input.replace(/[&<>"']/gu, character => escape[character])
}

function htmlDecode(input) {
  const names = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }
  return input.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/giu, (whole, entity) => {
    if (!entity.startsWith('#')) return Object.hasOwn(names, entity) ? names[entity] : whole
    const hex = entity[1].toLowerCase() === 'x'
    const point = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10)
    if (point < 1 || point > 0x10FFFF || (point >= 0xD800 && point <= 0xDFFF)) return '\uFFFD'
    return String.fromCodePoint(point)
  })
}

function strictInteger(input, min, max) {
  if (!/^-?(?:0|[1-9]\d*)$/u.test(input.trim())) throw new Error('Nhập số nguyên thập phân hợp lệ.')
  const value = Number(input.trim())
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error('Giá trị phải nằm trong khoảng ' + min + ' đến ' + max + '.')
  }
  return value
}

function randomBelow(size) {
  const limit = 0x100000000 - (0x100000000 % size)
  const buffer = new Uint32Array(1)
  do {
    globalThis.crypto.getRandomValues(buffer)
  } while (buffer[0] >= limit)
  return buffer[0] % size
}

function randomCharacters(length, alphabet) {
  return Array.from({ length }, () => alphabet[randomBelow(alphabet.length)]).join('')
}

function hex(bytes) {
  return [...bytes].map(value => value.toString(16).padStart(2, '0')).join('')
}

function readHex(input) {
  const clean = input.replace(/[\t\r\n ]/gu, '')
  if (!/^(?:[0-9a-f]{2})*$/iu.test(clean)) throw new Error('Hex phải có hai chữ số trên mỗi byte.')
  return Uint8Array.from(clean.match(/../gu) ?? [], value => Number.parseInt(value, 16))
}

function xmlText(value) {
  if (/[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(value)) {
    throw new Error('Dữ liệu chứa ký tự không được XML 1.0 hỗ trợ.')
  }
  return htmlEncode(value).replaceAll('\r', '&#13;')
}

function jsonToXml(value, depth = 0) {
  if (depth > 100) throw new Error('Cấu trúc JSON vượt quá 100 cấp.')
  if (value === null) return '<null/>'
  if (Array.isArray(value)) return '<array>' + value.map(item => '<item>' + jsonToXml(item, depth + 1) + '</item>').join('') + '</array>'
  if (typeof value === 'object') {
    return '<object>' + Object.entries(value).map(([key, item]) => '<field name="' + xmlText(key).replaceAll('\t', '&#9;').replaceAll('\n', '&#10;') + '">' + jsonToXml(item, depth + 1) + '</field>').join('') + '</object>'
  }
  return '<' + typeof value + '>' + xmlText(String(value)) + '</' + typeof value + '>'
}

function inferredType(value, depth = 0) {
  if (depth > 40) throw new Error('Dữ liệu mẫu vượt quá 40 cấp.')
  if (value === null) return 'null'
  if (Array.isArray(value)) {
    const items = [...new Set(value.map(item => inferredType(item, depth + 1)))]
    return 'Array<' + (items.join(' | ') || 'unknown') + '>'
  }
  if (typeof value === 'object') {
    const propertyTypes = Object.entries(value).map(([name, child]) => (
      JSON.stringify(name) + ': ' + inferredType(child, depth + 1)
    ))
    return '{ ' + (propertyTypes.length ? propertyTypes.join('; ') + '; ' : '') + '}'
  }
  return typeof value
}

function inferredSchema(value, depth = 0) {
  if (depth > 40) throw new Error('Dữ liệu mẫu vượt quá 40 cấp.')
  if (value === null) return { type: 'null' }
  if (Array.isArray(value)) {
    const schemas = value.map(item => inferredSchema(item, depth + 1))
    const distinct = [...new Map(schemas.map(schema => [JSON.stringify(schema), schema])).values()]
    if (distinct.length === 0) return { type: 'array' }
    return { type: 'array', items: distinct.length === 1 ? distinct[0] : { anyOf: distinct } }
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value)
    const properties = Object.fromEntries(entries.map(([key, child]) => [key, inferredSchema(child, depth + 1)]))
    return { type: 'object', properties, required: entries.map(([key]) => key) }
  }
  return { type: typeof value === 'number' && Number.isInteger(value) ? 'integer' : typeof value }
}

const SQL_COLUMN_TYPE = /^(?:smallint|integer|bigint|boolean|date|text|uuid|jsonb|timestamp|timestamptz|varchar\([1-9][0-9]{0,3}\)|numeric\([1-9][0-9]?(?:,[0-9]{1,2})?\))$/iu

function columnDefinition(column) {
  if (!column || typeof column.name !== 'string' || typeof column.type !== 'string' || !SQL_COLUMN_TYPE.test(column.type)) {
    throw new Error('Mỗi cột cần name hợp lệ và type PostgreSQL được hỗ trợ.')
  }
  for (const flag of ['primaryKey', 'nullable', 'unique']) {
    if (Object.hasOwn(column, flag) && typeof column[flag] !== 'boolean') throw new Error('Tùy chọn ' + flag + ' cần giá trị boolean.')
  }
  if (column.primaryKey && column.nullable) throw new Error('Cột khóa chính không thể nhận NULL.')
  const prefix = sqlName(column.name) + ' ' + column.type.toUpperCase()
  const constraints = [
    column.primaryKey ? 'PRIMARY KEY' : null,
    column.unique && !column.primaryKey ? 'UNIQUE' : null,
    column.nullable === false && !column.primaryKey ? 'NOT NULL' : null,
    Object.hasOwn(column, 'defaultValue') ? 'DEFAULT ' + sqlLiteral(column.defaultValue) : null,
  ].filter(Boolean)
  return prefix + (constraints.length ? ' ' + constraints.join(' ') : '')
}

function sqlTableDefinition(input, table, alter) {
  const columns = parseJson(input)
  if (!Array.isArray(columns) || columns.length === 0 || columns.length > 100) {
    throw new Error('Nhập mảng có từ 1 đến 100 định nghĩa cột.')
  }
  const definitions = columns.map(columnDefinition)
  if (new Set(columns.map(column => column.name)).size !== columns.length) {
    throw new Error('Tên cột không được trùng lặp.')
  }
  if (columns.filter(column => column.primaryKey).length > 1) {
    throw new Error('Mẫu này chỉ hỗ trợ khóa chính một cột.')
  }
  const tableName = sqlName(table.trim())
  if (alter) return 'ALTER TABLE ' + tableName + '\n  ' + definitions.map(definition => 'ADD COLUMN ' + definition).join(',\n  ') + ';'
  return 'CREATE TABLE ' + tableName + ' (\n  ' + definitions.join(',\n  ') + '\n);'
}

const firstNames = ['An', 'Chi', 'Duy', 'Hà', 'Linh', 'Minh', 'Ngọc', 'Phương', 'Quân', 'Thảo', 'Tuấn']
const lastNames = ['Đặng', 'Đỗ', 'Lê', 'Nguyễn', 'Phạm', 'Trần', 'Võ']
const sampleLorem = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer vitae massa a lorem feugiat tristique. Donec non sapien id arcu condimentum tristique.'

function demoEmail() {
  return 'demo-' + randomCharacters(12, 'abcdefghijklmnopqrstuvwxyz0123456789') + '@example.com'
}

const outputMode = {
  options: [{ key: 'mode', label: 'Chế độ / Mode / モード', values: ['Encode', 'Decode'] }]
}
const postgresTable = { secondaryLabel: 'Tên bảng PostgreSQL / PostgreSQL table', secondaryExample: 'people', extension: 'sql' }
const withDiff = { secondaryLabel: 'Bản sau / After / 変更後' }

export const tools = [
  descriptor(1, 'JSON Formatter', 'Định dạng JSON', 'JSON整形', (input, _, { indent = '2' }) => {
    if (!['2', '4', 'Tab'].includes(indent)) throw new Error('Độ thụt lề không hợp lệ.')
    return formatJson(input, indent === 'Tab' ? '\t' : ' '.repeat(Number(indent)))
  }, sampleJson, { options: [{ key: 'indent', label: 'Thụt lề / Indent / インデント', values: ['2', '4', 'Tab'] }], extension: 'json' }),
  descriptor(2, 'JSON Validator', 'Kiểm tra JSON', 'JSON検証', input => {
    jsonTokens(input)
    return 'JSON: OK'
  }, sampleJson),
  descriptor(3, 'JSON Minifier', 'Thu gọn JSON', 'JSON圧縮', input => jsonTokens(input).join(''), sampleJson, { extension: 'json' }),
  descriptor(4, 'JSON Tree Viewer', 'Cây JSON', 'JSONツリービューアー', input => {
    const output = []
    function walk(value, label, depth) {
      if (depth > 75 || output.length > 50_000) throw new Error('Cây JSON vượt giới hạn chiều sâu hoặc số nút.')
      const prefix = '  '.repeat(depth) + label
      if (value !== null && typeof value === 'object') {
        output.push(prefix + (Array.isArray(value) ? ' []' : ' {}'))
        for (const [key, next] of Object.entries(value)) walk(next, Array.isArray(value) ? '[' + key + ']' : JSON.stringify(key), depth + 1)
      } else {
        output.push(prefix + ' = ' + JSON.stringify(value))
      }
    }
    walk(parseJson(input), '$', 0)
    return output.join('\n')
  }, sampleJson),
  descriptor(5, 'JSON Diff', 'So sánh JSON', 'JSON差分', (input, secondary) => diffLines(
    JSON.stringify(stableJson(parseJson(input)), null, 2), JSON.stringify(stableJson(parseJson(secondary)), null, 2)
  ), sampleJson, { ...withDiff, secondaryExample: '{"name":"Tiếng Việt","language":"にほんご"}', extension: 'diff' }),
  descriptor(6, 'JSON to CSV', 'JSON sang CSV', 'JSONからCSV', input => {
    const rows = readRows(input)
    const header = [...new Set(rows.flatMap(Object.keys))]
    if (header.length === 0 || header.length * rows.length > 100_000) throw new Error('Bảng CSV rỗng hoặc vượt 100.000 ô.')
    return stringifyCsv([header, ...rows.map(row => header.map(key => Object.hasOwn(row, key) ? row[key] : null))])
  }, sampleRows, { extension: 'csv' }),
  descriptor(8, 'JSON to XML', 'JSON sang XML', 'JSONからXML', input => '<?xml version="1.0" encoding="utf-8"?>\n' + jsonToXml(parseJson(input)), sampleJson, { extension: 'xml' }),
  descriptor(9, 'JSON to YAML', 'JSON sang YAML', 'JSONからYAML', input => {
    return stringifyYaml(parseJson(input), { aliasDuplicateObjects: false, lineWidth: 0 })
  }, sampleJson, { extension: 'yaml' }),
  descriptor(10, 'JSON to TypeScript Interface', 'JSON sang TypeScript', 'JSONからTypeScriptインターフェース', (input, name) => {
    const inputName = name.trim()
    if (!/^[A-Z][A-Za-z0-9_]{0,63}$/u.test(inputName)) throw new Error('Tên kiểu TypeScript cần bắt đầu bằng chữ hoa ASCII.')
    const value = parseJson(input)
    const type = inferredType(value)
    return type.startsWith('{') ? 'export interface ' + inputName + ' ' + type : 'export type ' + inputName + ' = ' + type + ';'
  }, sampleJson, { secondaryLabel: 'Tên kiểu / Type name / 型名', secondaryExample: 'Example', extension: 'ts' }),
  descriptor(13, 'JSON Schema Generator', 'Tạo JSON Schema từ mẫu', 'JSON Schema生成', input => {
    const schema = inferredSchema(parseJson(input))
    return JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', ...schema }, null, 2)
  }, sampleJson, { extension: 'json' }),
  descriptor(23, 'CSV to SQL', 'CSV sang SQL', 'CSVからSQL', (input, table) => sqlInsert(csvObjects(input), table), sampleCsv, postgresTable),
  descriptor(24, 'JSON to SQL', 'JSON sang SQL', 'JSONからSQL', (input, table) => sqlInsert(readRows(input), table), sampleRows, postgresTable),
  descriptor(25, 'SQL IN Clause Generator', 'Tạo mệnh đề SQL IN', 'SQL IN句生成', input => {
    const values = parseJson(input)
    if (!Array.isArray(values) || values.length === 0) throw new Error('Nhập mảng JSON có ít nhất một giá trị.')
    if (values.includes(null)) throw new Error('Dùng IS NULL riêng khi cần lọc giá trị NULL.')
    return 'IN (' + values.map(sqlLiteral).join(', ') + ')'
  }, '[42, "田中", "O\'Brien"]', { extension: 'sql' }),
  descriptor(26, 'CREATE TABLE Generator', 'Tạo lệnh CREATE TABLE', 'CREATE TABLE文生成', (input, table) => {
    return sqlTableDefinition(input, table, false)
  }, '[{"name":"id","type":"integer","primaryKey":true},{"name":"name","type":"varchar(100)","nullable":false}]', postgresTable),
  descriptor(27, 'ALTER TABLE Generator', 'Tạo lệnh ALTER TABLE thêm cột', 'ALTER TABLE列追加文生成', (input, table) => {
    return sqlTableDefinition(input, table, true)
  }, '[{"name":"active","type":"boolean","defaultValue":true,"nullable":false}]', postgresTable),
  descriptor(28, 'INSERT Statement Generator', 'Tạo lệnh INSERT', 'INSERT文生成', (input, table) => sqlInsert([parseJson(input)], table), '{"id":1,"name":"田中"}', postgresTable),
  descriptor(29, 'UPDATE Statement Generator', 'Tạo lệnh UPDATE', 'UPDATE文生成', (input, config) => {
    const settings = parseJson(config)
    if (!settings || typeof settings.table !== 'string') throw new Error('Cấu hình JSON cần tên table và đối tượng where.')
    const sets = requireSqlRecord(parseJson(input)).map(([key, value]) => sqlName(key) + ' = ' + sqlLiteral(value)).join(', ')
    return 'UPDATE ' + sqlName(settings.table.trim()) + ' SET ' + sets + ' WHERE ' + sqlWhere(settings.where) + ';'
  }, '{"name":"田中"}', { secondaryLabel: 'Cấu hình PostgreSQL / PostgreSQL config', secondaryExample: '{"table":"people","where":{"id":1}}', extension: 'sql' }),
  descriptor(30, 'DELETE Statement Generator', 'Tạo lệnh DELETE', 'DELETE文生成', (input, table) => (
    'DELETE FROM ' + sqlName(table.trim()) + ' WHERE ' + sqlWhere(parseJson(input)) + ';'
  ), '{"id":1}', postgresTable),
  descriptor(46, 'CSV Diff', 'So sánh CSV', 'CSV差分', (input, secondary) => diffLines(
    parseCsv(input).map(row => JSON.stringify(row)).join('\n'), parseCsv(secondary).map(row => JSON.stringify(row)).join('\n')
  ), sampleCsv, { ...withDiff, secondaryExample: 'id,name\n1,Nguyễn\n2,鈴木', extension: 'diff' }),
  descriptor(49, 'Remove Duplicate Rows', 'Xóa dòng CSV trùng', 'CSV重複行削除', input => {
    const [header, ...rows] = parseCsv(input)
    return stringifyCsv([header, ...new Map(rows.map(row => [JSON.stringify(row), row])).values()])
  }, sampleCsv + '\n2,田中', { extension: 'csv' }),
  descriptor(50, 'CSV Viewer', 'Xem dữ liệu CSV', 'CSVビューアー', input => JSON.stringify(parseCsv(input), null, 2), sampleCsv, { extension: 'json' }),
  descriptor(51, 'CSV Validator', 'Kiểm tra CSV', 'CSV検証', input => {
    const rows = parseCsv(input)
    return 'CSV: OK · ' + rows.length + ' × ' + rows[0].length
  }, sampleCsv),
  descriptor(52, 'CSV Column Extractor', 'Trích xuất cột CSV', 'CSV列抽出', (input, column) => {
    const rows = parseCsv(input)
    const target = column.trim()
    const indices = rows[0].map((name, index) => name === target ? index : -1).filter(index => index !== -1)
    if (!target || indices.length !== 1) throw new Error('Nhập tên cột duy nhất từ dòng tiêu đề.')
    return stringifyCsv(rows.map(row => [row[indices[0]]]))
  }, sampleCsv, { secondaryLabel: 'Tên cột / Column name / 列名', secondaryExample: 'name', extension: 'csv' }),
  descriptor(53, 'CSV Delimiter Converter', 'Đổi dấu phân cách CSV', 'CSV区切り文字変換', (input, _, { from = 'Comma', to = 'Semicolon' }) => {
    const separator = { Comma: ',', Semicolon: ';', Tab: '\t', Pipe: '|' }
    if (!Object.hasOwn(separator, from) || !Object.hasOwn(separator, to)) throw new Error('Dấu phân cách không hợp lệ.')
    return stringifyCsv(parseCsv(input, separator[from]), separator[to])
  }, sampleCsv, { options: [
    { key: 'from', label: 'Dấu nguồn / From / 変換元', values: ['Comma', 'Semicolon', 'Tab', 'Pipe'] },
    { key: 'to', label: 'Dấu đích / To / 変換先', values: ['Semicolon', 'Comma', 'Tab', 'Pipe'] },
  ], extension: 'csv' }),
  descriptor(56, 'Text Diff', 'So sánh văn bản', 'テキスト差分', diffLines, sampleText, { ...withDiff, secondaryExample: 'Xin chào\nこんばんは\nXin chào', extension: 'diff' }),
  descriptor(57, 'Word Counter', 'Đếm từ', '単語数カウンター', input => {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' })
    let count = 0
    for (const item of segmenter.segment(input)) if (item.isWordLike) count++
    return String(count)
  }, sampleText),
  descriptor(58, 'Character Counter', 'Đếm ký tự', '文字数カウンター', (input, _, { mode = 'Grapheme' }) => {
    if (mode === 'UTF-16') return String(input.length)
    if (mode === 'Code point') return String([...input].length)
    if (mode !== 'Grapheme') throw new Error('Đơn vị đếm không hợp lệ.')
    let count = 0
    for (const _ of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(input)) count++
    return String(count)
  }, 'á🇻🇳あ', { options: [{ key: 'mode', label: 'Đơn vị / Unit / 単位', values: ['Grapheme', 'Code point', 'UTF-16'] }] }),
  descriptor(59, 'Byte Counter', 'Đếm byte UTF-8', 'UTF-8バイト数カウンター', input => String(textEncode(input).length), sampleText),
  descriptor(60, 'Line Counter', 'Đếm dòng', '行数カウンター', input => String(lines(input).length), sampleText),
  descriptor(61, 'Remove Duplicate Lines', 'Xóa dòng trùng', '重複行削除', input => [...new Set(lines(input))].join('\n'), sampleText),
  descriptor(62, 'Remove Empty Lines', 'Xóa dòng trống', '空行削除', input => lines(input).filter(line => line.trim()).join('\n'), 'Xin chào\n\nこんにちは'),
  descriptor(63, 'Remove Extra Spaces', 'Thu gọn khoảng trắng', '余分なスペース削除', input => lines(input).map(line => line.trim().replace(/[^\S\r\n]+/gu, ' ')).join('\n'), '  Xin   chào\nこんにちは　世界'),
  descriptor(64, 'Sort Lines', 'Sắp xếp dòng', '行ソート', (input, _, { locale = 'vi' }) => {
    if (!['vi', 'ja', 'en'].includes(locale)) throw new Error('Ngôn ngữ sắp xếp không hợp lệ.')
    return lines(input).sort(new Intl.Collator(locale).compare).join('\n')
  }, 'Đà Nẵng\nAn Giang\nCần Thơ', { options: [{ key: 'locale', label: 'Ngôn ngữ / Locale / 言語', values: ['vi', 'ja', 'en'] }] }),
  descriptor(65, 'Reverse Lines', 'Đảo thứ tự dòng', '行順反転', input => lines(input).reverse().join('\n'), '一\n二\n三'),
  descriptor(66, 'Find and Replace', 'Tìm và thay thế', '検索と置換', (input, config) => {
    const settings = parseJson(config)
    if (!settings || typeof settings.find !== 'string' || !settings.find || typeof settings.replace !== 'string') throw new Error('Nhập JSON với chuỗi find khác rỗng và chuỗi replace.')
    const matches = input.split(settings.find)
    if (input.length + (matches.length - 1) * (settings.replace.length - settings.find.length) > MAX_INPUT_LENGTH * 2) throw new Error('Kết quả thay thế vượt giới hạn.')
    return matches.join(settings.replace)
  }, sampleText, { secondaryLabel: 'Cấu hình JSON / JSON settings / JSON設定', secondaryExample: '{"find":"Xin chào","replace":"Chào bạn"}' }),
  descriptor(67, 'Uppercase/Lowercase', 'Đổi chữ hoa và chữ thường', '大文字・小文字変換', (input, _, { mode = 'Uppercase' }) => {
    if (mode === 'Uppercase') return input.toUpperCase()
    if (mode === 'Lowercase') return input.toLowerCase()
    throw new Error('Chế độ chữ hoa và chữ thường không hợp lệ.')
  }, sampleText, { options: [{ key: 'mode', label: 'Kiểu chữ / Case / 大小文字', values: ['Uppercase', 'Lowercase'] }] }),
  descriptor(68, 'camelCase', 'Chuyển sang camelCase', 'camelCase変換', input => {
    const [first = '', ...rest] = splitWords(input)
    return first + rest.map(upperFirst).join('')
  }, 'JSON dữ liệu mẫu'),
  descriptor(69, 'snake_case', 'Chuyển sang snake_case', 'snake_case変換', input => splitWords(input).join('_'), 'JSON dữ liệu mẫu'),
  descriptor(70, 'PascalCase', 'Chuyển sang PascalCase', 'PascalCase変換', input => splitWords(input).map(upperFirst).join(''), 'JSON dữ liệu mẫu'),
  descriptor(71, 'kebab-case', 'Chuyển sang kebab-case', 'kebab-case変換', input => splitWords(input).join('-'), 'JSON dữ liệu mẫu'),
  descriptor(72, 'Text Escape/Unescape', 'Escape và unescape chuỗi JSON', 'JSON文字列エスケープ', (input, _, { mode = 'Encode' }) => {
    if (mode === 'Encode') return JSON.stringify(input)
    if (mode !== 'Decode') throw new Error('Chế độ không hợp lệ.')
    const decoded = parseJson(input)
    if (typeof decoded !== 'string') throw new Error('Nhập một chuỗi JSON đặt giữa dấu ngoặc kép.')
    return decoded
  }, sampleText, outputMode),
  descriptor(73, 'Text to Array', 'Dòng văn bản sang mảng', '行テキストから配列', input => JSON.stringify(lines(input), null, 2), sampleText, { extension: 'json' }),
  descriptor(74, 'Array to Text', 'Mảng chuỗi sang văn bản', '文字列配列からテキスト', input => {
    const array = parseJson(input)
    if (!Array.isArray(array) || array.some(item => typeof item !== 'string')) throw new Error('Nhập một mảng JSON chỉ chứa chuỗi.')
    return array.join('\n')
  }, '["Tiếng Việt", "日本語"]'),
  descriptor(75, 'CRLF/LF Converter', 'Chuyển đổi xuống dòng CRLF/LF', 'CRLF・LF変換', (input, _, { newline = 'LF' }) => {
    if (!['LF', 'CRLF'].includes(newline)) throw new Error('Kiểu xuống dòng không hợp lệ.')
    return lines(input).join(newline === 'LF' ? '\n' : '\r\n')
  }, 'Xin chào\r\nこんにちは', { options: [{ key: 'newline', label: 'Xuống dòng / Line ending / 改行', values: ['LF', 'CRLF'] }] }),
  descriptor(76, 'Base64 Encode', 'Mã hóa Base64', 'Base64エンコード', input => encodeBase64(textEncode(input)), 'Tiếng Việt và 日本語'),
  descriptor(77, 'Base64 Decode', 'Giải mã Base64', 'Base64デコード', input => decodeUtf8(decodeBase64(input)), '5pel5pys6Kqe'),
  descriptor(80, 'URL Encode/Decode', 'Mã hóa và giải mã URL', 'URLエンコード・デコード', (input, _, { mode = 'Encode' }) => {
    if (mode === 'Encode') return encodeURIComponent(input)
    if (mode === 'Decode') return decodeURIComponent(input)
    throw new Error('Chế độ không hợp lệ.')
  }, 'Tiếng Việt & 日本語', outputMode),
  descriptor(81, 'HTML Encode/Decode', 'Mã hóa và giải mã thực thể HTML', 'HTML実体参照エンコード・デコード', (input, _, { mode = 'Encode' }) => {
    if (mode === 'Encode') return htmlEncode(input)
    if (mode === 'Decode') return htmlDecode(input)
    throw new Error('Chế độ không hợp lệ.')
  }, '<p>Tiếng Việt & 日本語</p>', outputMode),
  descriptor(82, 'Unicode Encode/Decode', 'Mã hóa và giải mã Unicode escape', 'Unicodeエスケープ変換', (input, _, { mode = 'Encode' }) => {
    if (mode === 'Encode') {
      return Array.from({ length: input.length }, (_, index) => '\\u' + input.charCodeAt(index).toString(16).padStart(4, '0')).join('')
    }
    if (mode !== 'Decode' || !/^(?:\\u[0-9a-f]{4})*$/iu.test(input)) throw new Error('Nhập các mã \\uXXXX liên tiếp.')
    return input.replace(/\\u([0-9a-f]{4})/giu, (_, code) => String.fromCharCode(Number.parseInt(code, 16)))
  }, 'Tiếng Việt・日本語・🌿', outputMode),
  descriptor(83, 'JWT Decoder', 'Đọc JWT', 'JWTデコーダー', input => {
    const parts = input.trim().split('.')
    if (parts.length !== 3 || !parts[0] || !parts[1] || parts.some(part => !/^[\w-]*$/u.test(part))) throw new Error('Nhập JWT dạng compact JWS có ba phần Base64URL.')
    const decodePart = part => {
      const padded = part.replaceAll('-', '+').replaceAll('_', '/').padEnd(Math.ceil(part.length / 4) * 4, '=')
      const tokenObject = parseJson(decodeUtf8(decodeBase64(padded)))
      if (!tokenObject || typeof tokenObject !== 'object' || Array.isArray(tokenObject)) throw new Error('Header và payload JWT phải là đối tượng JSON.')
      return tokenObject
    }
    return JSON.stringify({ verification: 'UNVERIFIED', header: decodePart(parts[0]), payload: decodePart(parts[1]) }, null, 2)
  }, 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJkZW1vIn0.', { extension: 'json' }),
  descriptor(85, 'Hex Encode/Decode', 'Mã hóa và giải mã Hex UTF-8', 'UTF-8・16進変換', (input, _, { mode = 'Encode' }) => {
    if (mode === 'Encode') return hex(textEncode(input))
    if (mode === 'Decode') return decodeUtf8(readHex(input))
    throw new Error('Chế độ không hợp lệ.')
  }, 'Tiếng Việt & 日本語', outputMode),
  descriptor(86, 'Binary Converter', 'Chuyển đổi nhị phân', '2進数変換', (input, _, { mode = 'Decimal → Binary' }) => {
    const value = input.trim()
    const decimal = mode === 'Decimal → Binary'
    const binary = mode === 'Binary → Decimal'
    if ((!decimal && !binary) || !(decimal ? /^\d{1,256}$/u : /^[01]{1,852}$/u).test(value)) {
      throw new Error('Nhập số nguyên không âm trong cơ số nguồn, tối đa 256 chữ số thập phân hoặc 852 bit.')
    }
    return (decimal ? BigInt(value) : BigInt('0b' + value)).toString(decimal ? 2 : 10)
  }, '255', { options: [{ key: 'mode', label: 'Hướng / Direction / 方向', values: ['Decimal → Binary', 'Binary → Decimal'] }] }),
  descriptor(87, 'ASCII Converter', 'Chuyển ký tự và mã ASCII', 'ASCII変換', (input, _, { mode = 'Encode' }) => {
    if (mode === 'Encode') {
      if (/[^\x00-\x7f]/u.test(input)) throw new Error('ASCII chỉ hỗ trợ mã ký tự 0–127.')
      return [...input].map(character => character.charCodeAt(0)).join(' ')
    }
    if (mode !== 'Decode') throw new Error('Chế độ không hợp lệ.')
    return input.trim() === '' ? '' : input.trim().split(/\s+/u).map(code => String.fromCharCode(strictInteger(code, 0, 127))).join('')
  }, 'DevToolBox', outputMode),
  descriptor(88, 'UTF-8 Converter', 'Chuyển văn bản và byte UTF-8', 'UTF-8バイト変換', (input, _, { mode = 'Encode' }) => {
    if (mode === 'Encode') return [...textEncode(input)].join(' ')
    if (mode !== 'Decode') throw new Error('Chế độ không hợp lệ.')
    return decodeUtf8(Uint8Array.from(input.trim() === '' ? [] : input.trim().split(/\s+/u), byte => strictInteger(byte, 0, 255)))
  }, 'Tiếng Việt・日本語', outputMode),
  descriptor(91, 'UUID Generator', 'Tạo UUID v4', 'UUID v4生成', input => Array.from({ length: strictInteger(input, 1, 1000) }, () => globalThis.crypto.randomUUID()).join('\n'), '5', { inputLabel: 'Số lượng / Quantity / 件数' }),
  descriptor(92, 'ULID Generator', 'Tạo ULID', 'ULID生成', input => {
    const count = strictInteger(input, 1, 1000)
    const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
    const now = Date.now()
    const timestamp = Array.from({ length: 10 }, (_, index) => alphabet[Math.floor(now / 32 ** (9 - index)) % 32]).join('')
    return Array.from({ length: count }, () => timestamp + randomCharacters(16, alphabet)).join('\n')
  }, '5', { inputLabel: 'Số lượng / Quantity / 件数' }),
  descriptor(93, 'Password Generator', 'Tạo mật khẩu', 'パスワード生成', input => randomCharacters(strictInteger(input, 12, 256), 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*_-+=?'), '24', { inputLabel: 'Độ dài / Length / 長さ' }),
  descriptor(94, 'Random String Generator', 'Tạo chuỗi ngẫu nhiên', 'ランダム文字列生成', input => randomCharacters(strictInteger(input, 1, 4096), 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'), '32', { inputLabel: 'Độ dài / Length / 長さ' }),
  descriptor(95, 'Random Number Generator', 'Tạo số nguyên ngẫu nhiên', 'ランダム整数生成', (input, secondary) => {
    const min = strictInteger(input, -2147483648, 2147483647)
    const max = strictInteger(secondary, -2147483648, 2147483647)
    if (min > max) throw new Error('Giá trị nhỏ nhất phải nhỏ hơn hoặc bằng giá trị lớn nhất.')
    return String(min + randomBelow(max - min + 1))
  }, '1', { inputLabel: 'Nhỏ nhất / Minimum / 最小', secondaryLabel: 'Lớn nhất / Maximum / 最大', secondaryExample: '100' }),
  descriptor(98, 'Lorem Ipsum Generator', 'Tạo đoạn văn Lorem Ipsum', 'Lorem Ipsum生成', input => {
    return Array.from({ length: strictInteger(input, 1, 100) }, () => sampleLorem).join('\n\n')
  }, '3', { inputLabel: 'Số đoạn / Paragraphs / 段落数' }),
  descriptor(99, 'Mock User Generator', 'Tạo người dùng giả lập', 'テストユーザー生成', input => {
    const total = strictInteger(input, 1, 1000)
    const users = Array.from({ length: total }, (_, index) => {
      const name = lastNames[randomBelow(lastNames.length)] + ' ' + firstNames[randomBelow(firstNames.length)]
      return { id: 'demo-' + String(index + 1), name, email: demoEmail(), active: randomBelow(2) === 1 }
    })
    return JSON.stringify(users, null, 2)
  }, '5', { inputLabel: 'Số lượng / Quantity / 件数', extension: 'json' }),
  descriptor(101, 'Mock Email Generator', 'Tạo email giả lập', 'テストメールアドレス生成', input => {
    return Array.from({ length: strictInteger(input, 1, 1000) }, () => demoEmail()).join('\n')
  }, '5', { inputLabel: 'Số lượng / Quantity / 件数' }),
  descriptor(104, 'Hash Generator', 'Tạo mã băm SHA-2', 'SHA-2ハッシュ生成', async (input, _, { algorithm = 'SHA-256' }) => {
    if (!['SHA-256', 'SHA-384', 'SHA-512'].includes(algorithm)) throw new Error('Thuật toán băm không hợp lệ.')
    const digest = await globalThis.crypto.subtle.digest(algorithm, textEncode(input))
    return hex(new Uint8Array(digest))
  }, 'DevToolBox', { options: [{ key: 'algorithm', label: 'Thuật toán / Algorithm / アルゴリズム', values: ['SHA-256', 'SHA-384', 'SHA-512'] }] }),
  descriptor(105, 'HMAC Generator', 'Tạo HMAC SHA-2', 'HMAC SHA-2生成', async (input, secret, { algorithm = 'SHA-256' }) => {
    if (!['SHA-256', 'SHA-384', 'SHA-512'].includes(algorithm) || !secret) throw new Error('Chọn thuật toán SHA-2 và nhập khóa HMAC khác rỗng.')
    const key = await globalThis.crypto.subtle.importKey('raw', textEncode(secret), { name: 'HMAC', hash: algorithm }, false, ['sign'])
    const signature = await globalThis.crypto.subtle.sign('HMAC', key, textEncode(input))
    return hex(new Uint8Array(signature))
  }, 'The quick brown fox jumps over the lazy dog', { secondaryLabel: 'Khóa UTF-8 / UTF-8 key / UTF-8鍵', secondaryExample: 'demo-key', options: [{ key: 'algorithm', label: 'Thuật toán / Algorithm / アルゴリズム', values: ['SHA-256', 'SHA-384', 'SHA-512'] }] }),
]
