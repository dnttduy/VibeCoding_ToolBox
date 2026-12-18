import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import pg from 'pg';
import { createPlatformServer } from '../src/http.ts';
const root = path.resolve(process.env.DTB_MIGRATION_DIR ?? fileURLToPath(new URL('../../../database/', import.meta.url)));
const url = process.env.DTB_TEST_ADMIN_URL;
assert.ok(url, 'Set DTB_TEST_ADMIN_URL for a disposable PostgreSQL cluster with trust authentication.');
const adminUrl = new URL(url);
assert.ok(['127.0.0.1','localhost','[::1]'].includes(adminUrl.hostname), 'Use a disposable loopback test cluster.');
const cluster = new pg.Client({connectionString: adminUrl.href});
await cluster.connect();
const name = 'dtb_' + Date.now();
await cluster.query('CREATE DATABASE "'+name+'" ENCODING \'UTF8\' TEMPLATE template0');
await cluster.end();
const databaseUrl = new URL(adminUrl);
databaseUrl.pathname = '/' + name;
const db = new pg.Client({connectionString:databaseUrl.href});
await db.connect();
async function sqlFile(file) {
  const content = await readFile(file, 'utf8');
  const lines = [];
  for (const line of content.split('\n')) {
    const sub = /^\s*\\ir (.+)$/.exec(line);
    if (sub) lines.push(await sqlFile(path.resolve(path.dirname(file),sub[1])));
    else if (!/^\s*\\set /.test(line)) lines.push(line);
  }
  return lines.join('\n');
}
const migration = await sqlFile(path.join(root,'Migrations/0001_initial.sql'));
for (let run=0; run<2; run++) {
  const {rows} = await db.query("SELECT to_regnamespace('devtoolbox') IS NOT NULL AS present");
  const parts = /^([\s\S]*?)SELECT to_regnamespace[^\n]*\n\s*\\if[^\n]*\n([\s\S]*?)\\else\n([\s\S]*?)\\endif\n([\s\S]*)$/.exec(migration);
  assert.ok(parts);
  await db.query(parts[1] + (rows[0].present ? parts[2] : parts[3]) + parts[4]);
}
const results = await db.query(await sqlFile(path.join(root,'SQL/99_verify_database.sql')));
console.log('PG', (await db.query('SHOW server_version')).rows[0], results.at(-1).rows[0]);
assert.equal(results.at(-1).rows[0].tables,'33');
await db.query("DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'dtb_test_runtime') THEN CREATE ROLE dtb_test_runtime LOGIN; END IF; END $$; GRANT devtoolbox_app TO dtb_test_runtime");
await db.query('RESET search_path');
const enabled = await db.query('SELECT count(*)::int AS count FROM devtoolbox.tools WHERE enabled');
assert.equal(enabled.rows[0].count,158);
const translations = await db.query('SELECT count(*)::int AS count FROM devtoolbox.tool_translations');
assert.equal(translations.rows[0].count,561);
const runtimeUrl = new URL(databaseUrl);
runtimeUrl.username = 'dtb_test_runtime';
runtimeUrl.password = '';
const pool = new pg.Pool({connectionString:runtimeUrl.href,options:'-c search_path=devtoolbox,pg_catalog'});
const server = createPlatformServer(pool,{publicOrigin:'http://127.0.0.1',secureCookies:false});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
let checks=0;
async function request(route, method='GET', body, cookie, expected=200) {
  const response=await fetch(origin+route,{method,headers:{Origin:'http://127.0.0.1',...(body ? {'Content-Type':'application/json'} : {}),...(cookie ? {Cookie:cookie} : {})},...(body ? {body:JSON.stringify(body)}:{})});
  const data=await response.json();
  assert.equal(response.status,expected,route+' '+JSON.stringify(data));
  checks++;
  return {data,cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
try {
  await request('/api/health');
  const form={email:'fixture@example.test',password:'a-unique-fixture-password',display_name:'Người dùng kiểm thử'};
  const registered=await request('/api/auth/register','POST',form,undefined,201);
  const session=registered.cookie;
  await request('/api/me','GET',undefined,session);
  await request('/api/admin/overview','GET',undefined,session,403);
  await db.query("INSERT INTO devtoolbox.user_roles (user_id,role_code) VALUES ($1,'ADMIN')",[registered.data.id]);
  await request('/api/admin/overview','GET',undefined,session);
  await request('/api/admin/tools/1','PATCH',{enabled:false},session);
  assert.ok((await request('/api/tools/availability')).data.disabledToolIds.includes(1));
  await request('/api/admin/tools/1','PATCH',{enabled:true},session);
  const availability=(await request('/api/tools/availability')).data;
  assert.ok(!availability.disabledToolIds.includes(1));
  await request('/api/me/favorites/1','PUT',undefined,session);
  await request('/api/me/favorites','GET',undefined,session);
  await request('/api/me/export','GET',undefined,session);
  await request('/api/auth/logout','POST',undefined,session);
  await request('/api/me','GET',undefined,session,401);
  const logged=(await request('/api/auth/login','POST',form)).cookie;
  await request('/api/me','DELETE',{password:form.password},logged);
  await request('/api/me','GET',undefined,logged,401);
  console.log(checks+' REST checks passed');
} finally {
  await new Promise(resolve=>server.close(resolve));
  await pool.end();
  await db.end();
}
