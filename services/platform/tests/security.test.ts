import assert from 'node:assert/strict';
import test from 'node:test';
import { loadConfig } from '../src/config.ts';
import {
  createToken, hashPassword, HttpError, normalizeEmail, parseDisplayName, parsePassword, RateLimit,
  readToken, setSessionCookie, tokenHash, verifyPassword,
} from '../src/security.ts';
import { parsePreferences } from '../src/workspace.ts';

test('passwords preserve Unicode, receive separate salts, and reject an invalid hash', async () => {
  const password = 'Mật khẩu đủ dài 日本語';
  const first = await hashPassword(password);
  assert.notEqual(first, await hashPassword(password));
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword(password.toLowerCase(), first), false);
  assert.equal(await verifyPassword(password, 'invalid'), false);
});

test('account input rejects empty, malformed, and over-limit values', () => {
  assert.equal(normalizeEmail('  LE@Example.com '), 'le@example.com');
  assert.equal(parseDisplayName('  Lê 日本  '), 'Lê 日本');
  assert.throws(() => normalizeEmail('invalid'), HttpError);
  assert.throws(() => parseDisplayName(' '), HttpError);
  assert.throws(() => parseDisplayName('invalid\nname'), HttpError);
  assert.throws(() => parseDisplayName('🌱'.repeat(101)), HttpError);
  assert.throws(() => parseDisplayName('\uD800'), HttpError);
  assert.throws(() => parsePassword('short', true), HttpError);
  assert.throws(() => parsePassword('🙂'.repeat(129)), HttpError);
  assert.equal(parsePassword('🔒'.repeat(12), true), '🔒'.repeat(12));
});

test('session tokens are opaque and only the final cookie omits the token', () => {
  const token = createToken();
  assert.equal(token.length, 43);
  assert.notEqual(tokenHash(token), token);
  const cookie = setSessionCookie(token, true);
  assert.match(cookie, /^__Host-dtb_session=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /; Secure$/);
  assert.equal(readToken(cookie, true), token);
  assert.equal(readToken(cookie, false), undefined);
  assert.equal(readToken(`${cookie}; __Host-dtb_session=${token}`, true), undefined);
  assert.match(setSessionCookie('', true), /Max-Age=0/);
});

test('rate limit windows expire and the map has a hard capacity', () => {
  const limit = new RateLimit(2, 100, 2);
  assert.equal(limit.take('a', 0), true);
  assert.equal(limit.take('a', 1), true);
  assert.equal(limit.take('a', 2), false);
  assert.equal(limit.take('b', 3), true);
  assert.equal(limit.take('c', 4), false);
  assert.equal(limit.take('c', 103), true);
  assert.equal(limit.take('a', 104), true);
});

test('service allows loopback HTTP and requires HTTPS for a public origin', () => {
  const env = { DATABASE_URL: 'postgresql://localhost/devtoolbox' };
  assert.equal(loadConfig(env).secureCookies, false);
  assert.throws(() => loadConfig({ ...env, HOST: '0.0.0.0' }));
  assert.throws(() => loadConfig({ ...env, PUBLIC_ORIGIN: 'http://example.test' }));
  assert.throws(() => loadConfig({ ...env, PUBLIC_ORIGIN: 'https://example.test/' }));
  assert.equal(loadConfig({ ...env, PUBLIC_ORIGIN: 'https://example.test' }).secureCookies, true);
});

test('preferences require explicit locale, theme and opt-in switch', () => {
  assert.deepEqual(parsePreferences({ locale: 'ja', theme: 'dark', remember_recent: true }),
    { locale: 'ja', theme: 'dark', remember_recent: true });
  assert.throws(() => parsePreferences({ locale: 'ja', theme: 'dark' }), HttpError);
  assert.throws(() => parsePreferences({ locale: 'ko', theme: 'dark', remember_recent: false }), HttpError);
});
