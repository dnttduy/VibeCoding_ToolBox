import assert from 'node:assert/strict'
import test from 'node:test'
import { tools } from '../../packages/tools/core.mjs'

const byId = new Map(tools.map(tool => [tool.id, tool]))
const run = (id, input, secondary, options) => byId.get(id).run(input, secondary, options)

for (const tool of tools) {
  test(`core #${tool.id} sample and common input limits`, async () => {
    const result = await tool.run(tool.example)
    assert.equal(typeof result, 'string')
    assert.notEqual(result.length, 0)
    assert.throws(() => tool.run(123), /văn bản/u)
    assert.throws(() => tool.run('x'.repeat(500_001)), /500.000/u)
    assert.throws(() => tool.run('', 'x'.repeat(500_001)), /500.000/u)
  })
}

test('JSON formatting, validation and diff handle scalars, multiline structure and Unicode', () => {
  assert.equal(run(1, '{"日本語":[1,false]}', '', { indent: '4' }), '{\n    "日本語": [\n        1,\n        false\n    ]\n}')
  assert.equal(run(2, 'null'), 'JSON: OK')
  assert.equal(run(3, '  ["あ",   1]  '), '["あ",1]')
  assert.equal(run(4, '{"名":{"名前":"田中"},"hi":null}'), '$ {}\n  "名" {}\n    "名前" = "田中"\n  "hi" = null')
  for (const id of [1, 2, 3, 4, 5, 6, 8]) assert.throws(() => run(id, '{"a":}'), /JSON/u)
  assert.match(run(5, '{"__proto__":"x","a":[2],"b":3}', '{"a":[2],"__proto__":"x","b":3}'), /"__proto__": "x"/u)
  assert.doesNotMatch(run(5, '{"b":2,"a":3}', '{"a":3,"b":2}'), /^[+-]/mu)
  assert.match(run(5, '{"a":"田中"}', '{"a":"鈴木"}'), /-.*田中.*\n\+.*鈴木/u)
})

test('JSON to XML escapes attribute whitespace, element text and XML entities', () => {
  assert.match(run(8, '{"a&<\\r\\n\\t":["日本語 & <>",null,2,false]}'), /name="a&amp;&lt;&#13;&#10;&#9;".*日本語 &amp; &lt;&gt;.*<null\/>.*<number>2<\/number>.*<boolean>false<\/boolean>/u)
  assert.throws(() => run(8, '{"name":"\\u0000"}'), /XML/u)
})

test('CSV parser handles quotes, embedded CRLF, BOM, empty cells and trailing newline', () => {
  const input = '\uFEFF"city","message"\r\n東京,"Xin, chào\r\n""Việt Nam"""\r\n,""\r\n'
  assert.deepEqual(JSON.parse(run(50, input)), [['city', 'message'], ['東京', 'Xin, chào\r\n"Việt Nam"'], ['', '']])
  assert.equal(run(51, input), 'CSV: OK · 3 × 2')
  for (const broken of ['', 'a,b\nx', 'a,b\nx,"y', 'a,b\nx,y"z', 'a,b\nx,"y"z']) {
    for (const id of [46, 49, 50, 51, 52, 53]) assert.throws(() => run(id, broken), /CSV/u)
  }
  assert.equal(run(52, input, 'message'), 'message\r\n"Xin, chào\r\n""Việt Nam"""\r\n""')
  assert.throws(() => run(52, 'a,a\nx,y', 'a'), /duy nhất/u)
  assert.equal(run(53, 'a;b\n"田中;鈴木";こんにちは', '', { from: 'Semicolon', to: 'Tab' }), 'a\tb\r\n田中;鈴木\tこんにちは')
  assert.equal(run(49, 'id,name\n1,田中\n1,田中\n2,鈴木'), 'id,name\r\n1,田中\r\n2,鈴木')
  assert.match(run(46, 'id,name\n1,田中', 'id,name\n1,鈴木'), /-.*田中.*\n\+.*鈴木/u)
})

test('CSV export protects dangerous string prefixes and preserves typed negative numbers', () => {
  const result = run(6, '[{"@key":" =1+1","typed":-4,"safe":"Xin chào","__proto__":"田中"},{"typed":-1,"safe":"line\\n2","extra":null}]')
  assert.deepEqual(JSON.parse(run(50, result)), [
    ["'@key", 'typed', 'safe', '__proto__', 'extra'],
    ["' =1+1", '-4', 'Xin chào', '田中', ''],
    ['', '-1', 'line\n2', '', ''],
  ])
  assert.throws(() => run(6, '[null]'), /đối tượng/u)
  assert.throws(() => run(6, '[{}]'), /trống|rỗng/u)
  const roundTrip = run(53, 'a,b\n"日本,語","Xin ""chào"""', '', { from: 'Comma', to: 'Semicolon' })
  assert.equal(run(53, roundTrip, '', { from: 'Semicolon', to: 'Comma' }), 'a,b\r\n"日本,語","Xin ""chào"""')
})

test('PostgreSQL generators always quote literals and identifiers and require restrictive WHERE input', () => {
  assert.equal(run(24, '[{"name":"O\'Brien","active":true,"x":null}]', 'user'), `INSERT INTO "user" ("name", "active", "x") VALUES (E'O''Brien', TRUE, NULL);`)
  assert.equal(run(23, 'id,name\r\n1,田中', 'people'), `INSERT INTO "people" ("id", "name") VALUES (E'1', E'田中');`)
  assert.equal(run(25, '[23,"\\\\","Nhật Bản"]'), `IN (23, E'\\\\', E'Nhật Bản')`)
  assert.equal(run(28, '{"名":"田中"}'.replace('名', 'name'), 'people'), `INSERT INTO "people" ("name") VALUES (E'田中');`)
  assert.equal(run(29, '{"name":"田中"}', '{"table":"people","where":{"id":3,"removed":null}}'), `UPDATE "people" SET "name" = E'田中' WHERE "id" = 3 AND "removed" IS NULL;`)
  assert.equal(run(30, '{"id":1}', 'people'), 'DELETE FROM "people" WHERE "id" = 1;')
  assert.throws(() => run(29, '{"x":2}', '{"table":"people","where":{}}'), /ít nhất/u)
  assert.throws(() => run(30, '{}', 'people'), /ít nhất/u)
  assert.throws(() => run(24, '[{"x":1}]', 'invalid table'), /Tên SQL/u)
  assert.throws(() => run(24, '[{"x":"\\u0000"}]', 'people'), /NUL/u)
  assert.throws(() => run(23, 'x,x\n1,田中', 'people'), /trùng/u)
  assert.throws(() => run(25, '[null]'), /IS NULL/u)
})

test('text operations distinguish Unicode units, line endings and transformations', () => {
  assert.equal(run(57, 'Xin chào 123'), '3')
  assert.equal(run(58, 'á🇻🇳あ'), '3')
  assert.equal(run(58, 'á🇻🇳あ', '', { mode: 'Code point' }), '5')
  assert.equal(run(58, 'á🇻🇳あ', '', { mode: 'UTF-16' }), '7')
  assert.equal(run(59, 'Nhật語'), '9')
  assert.equal(run(60, ''), '0')
  assert.equal(run(60, 'a\n'), '2')
  assert.equal(run(61, 'あ\nい\r\nあ\rう'), 'あ\nい\nう')
  assert.equal(run(62, '一\n　\n二'), '一\n二')
  assert.equal(run(63, '　a　 b\r\nc'), 'a b\nc')
  assert.equal(run(64, 'b\r\na'), 'a\nb')
  assert.equal(run(65, '一\n二\r\n三'), '三\n二\n一')
  assert.equal(run(66, 'a*a*a', '{"find":"*","replace":"$&"}'), 'a$&a$&a')
  assert.throws(() => run(66, 'abc', '{"find":"","replace":"x"}'), /khác rỗng/u)
  assert.throws(() => run(66, 'a'.repeat(10_000), JSON.stringify({ find: 'a', replace: 'b'.repeat(1000) })), /giới hạn/u)
  assert.equal(run(67, 'ViỆt', '', { mode: 'Lowercase' }), 'việt')
  assert.equal(run(68, 'XMLHttp dữ Liệu'), 'xmlHttpDữLiệu')
  assert.equal(run(69, 'XMLHttp dữ Liệu'), 'xml_http_dữ_liệu')
  assert.equal(run(70, 'XMLHttp dữ Liệu'), 'XmlHttpDữLiệu')
  assert.equal(run(71, 'XMLHttp dữ Liệu'), 'xml-http-dữ-liệu')
  assert.equal(run(74, run(73, '一\n二\n')), '一\n二\n')
  assert.throws(() => run(74, '[1]'), /chỉ chứa chuỗi/u)
  assert.equal(run(75, 'a\nb\rc\r\nd', '', { newline: 'CRLF' }), 'a\r\nb\r\nc\r\nd')
  assert.equal(run(56, 'a\nb\nc', 'a\nB\nc'), '  a\n- b\n+ B\n  c')
  assert.throws(() => run(56, ('x\n').repeat(1100), ('y\n').repeat(1100)), /giới hạn/u)
})

test('encoding round-trips Unicode and rejects malformed sequences', () => {
  const text = '\uFEFFViệt が\r\n🚆 <>&\'"'
  assert.equal(run(77, run(76, text)), text)
  for (const id of [72, 80, 81, 82, 85, 88]) assert.equal(run(id, run(id, text), '', { mode: 'Decode' }), text)
  assert.equal(run(87, run(87, 'Hello\0'), '', { mode: 'Decode' }), 'Hello\0')
  assert.throws(() => run(77, '***'), /Base64/u)
  assert.throws(() => run(77, 'YR=='), /bit đệm/u)
  assert.throws(() => run(77, '/w=='), /UTF-8/u)
  assert.throws(() => run(85, 'A', '', { mode: 'Decode' }), /Hex/u)
  assert.throws(() => run(87, 'あ'), /ASCII/u)
  assert.throws(() => run(88, '256', '', { mode: 'Decode' }), /255/u)
  assert.throws(() => run(88, '192 128', '', { mode: 'Decode' }), /UTF-8/u)
  assert.match(run(81, '&#x3042;&amp;lt;&#0;&#xD800;', '', { mode: 'Decode' }), /^あ&lt;��$/u)
  assert.equal(run(86, '9007199254740993'), '100000000000000000000000000000000000000000000000000001')
  assert.equal(run(86, '11111111', '', { mode: 'Binary → Decimal' }), '255')
  assert.throws(() => run(86, '12', '', { mode: 'Binary → Decimal' }), /cơ số/u)
})

test('JWT decoder explicitly returns unverified claims and refuses malformed input', () => {
  assert.deepEqual(JSON.parse(run(83, byId.get(83).example)), {
    verification: 'UNVERIFIED', header: { alg: 'none' }, payload: { sub: 'demo' },
  })
  assert.throws(() => run(83, 'aa.bb'), /compact JWS/u)
  assert.throws(() => run(83, 'ZHVtbXk.e30.'), /JSON/u)
})

test('secure generators enforce count, range and alphabet boundaries and match SHA-2/HMAC known vectors', async () => {
  assert.equal(run(91, '3').split('\n').length, 3)
  assert.match(run(91, '1'), /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/u)
  assert.match(run(92, '1'), /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/u)
  assert.match(run(93, '12'), /^[A-Za-z0-9!@#$%^&*_=+?\-]{12}$/u)
  assert.match(run(94, '32'), /^[A-Za-z0-9]{32}$/u)
  assert.equal(run(95, '-2', '-2'), '-2')
  assert(Number(run(95, '-2147483648', '2147483647')) <= 2147483647)
  for (const [id, input] of [[91, '0'], [92, '1001'], [93, '11'], [94, '1.5'], [95, '101']]) {
    assert.throws(() => run(id, input), /khoảng|nguyên|lớn nhất/u)
  }
  assert.equal(await run(104, 'abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  assert.equal(await run(105, 'The quick brown fox jumps over the lazy dog', 'key'), 'f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8')
  await assert.rejects(run(104, 'abc', '', { algorithm: 'SHA-1' }), /không hợp lệ/u)
  await assert.rejects(run(105, 'abc', ''), /khác rỗng/u)
})
