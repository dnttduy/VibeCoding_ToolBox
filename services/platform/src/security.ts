import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';

export const SESSION_SECONDS = 60 * 60 * 24 * 7;
const SALT_BYTES = 16;
const KEY_BYTES = 64;
const scryptOptions = { N: 2 ** 15, r: 8, p: 1, maxmem: 48 * 1024 * 1024 };
const dummySalt = Buffer.alloc(SALT_BYTES);
const dummyHash = Buffer.alloc(KEY_BYTES);
const sessionTokenPattern = /^[A-Za-z0-9_-]{43}$/;
const maximumBodySize = 16_384;

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_BYTES, scryptOptions, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await deriveKey(password, salt);
  return ['scrypt-v1', salt.toString('hex'), key.toString('hex')].join('$');
}

export async function verifyPassword(password: string, storedHash?: string | null): Promise<boolean> {
  const encoded = /^scrypt-v1\$([a-f0-9]{32})\$([a-f0-9]{128})$/.exec(storedHash ?? '');
  const salt = encoded ? Buffer.from(encoded[1], 'hex') : dummySalt;
  const expected = encoded ? Buffer.from(encoded[2], 'hex') : dummyHash;
  const actual = await deriveKey(password, salt);
  return timingSafeEqual(actual, expected) && encoded !== null;
}

export function normalizeEmail(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'invalid_email');
  const email = value.trim().toLowerCase();
  if (!email.isWellFormed() || email.length > 254 || !/^[^\s@\u0000-\u001f]+@[^\s@\u0000-\u001f]+\.[^\s@\u0000-\u001f]+$/u.test(email)) {
    throw new HttpError(400, 'invalid_email');
  }
  return email;
}

export function parsePassword(value: unknown, register = false): string {
  if (typeof value !== 'string' || !value || !value.isWellFormed() || Buffer.byteLength(value) > 512 || (register && [...value].length < 12)) {
    throw new HttpError(400, 'invalid_password');
  }
  return value;
}

export function parseDisplayName(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'invalid_display_name');
  const name = value.trim();
  if (!name.isWellFormed() || name.length < 1 || [...name].length > 100 || /[\u0000-\u001f\u007f]/u.test(name)) {
    throw new HttpError(400, 'invalid_display_name');
  }
  return name;
}

export function createToken(): string {
  return randomBytes(32).toString('base64url');
}

export function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function readToken(cookie: string | undefined, secure: boolean): string | undefined {
  const prefix = secure ? '__Host-dtb_session=' : 'dtb_session=';
  const matches = (cookie ?? '').split(';').map((part) => part.trim()).filter((part) => part.startsWith(prefix));
  if (matches.length !== 1) return;
  const token = matches[0].slice(prefix.length);
  if (sessionTokenPattern.test(token)) return token;
}

export function setSessionCookie(token: string, secure: boolean): string {
  const name = secure ? '__Host-dtb_session' : 'dtb_session';
  return `${name}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${token ? SESSION_SECONDS : 0}${secure ? '; Secure' : ''}`;
}

export function requireOrigin(request: IncomingMessage, origin: string) {
  if (request.headers.origin !== origin) throw new HttpError(403, 'origin_required');
}

export async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    request.resume();
    throw new HttpError(415, 'json_required');
  }
  if (Number(request.headers['content-length']) > maximumBodySize) {
    request.resume();
    throw new HttpError(413, 'body_too_large');
  }
  const chunks = await new Promise<Buffer[]>((resolve, reject) => {
    const data: Buffer[] = [];
    let bytes = 0;

    function cleanup() {
      request.off('data', collect);
      request.off('end', finish);
      request.off('error', abort);
      request.off('aborted', abort);
    }

    function abort() {
      cleanup();
      reject(new HttpError(400, 'request_interrupted'));
    }

    function finish() {
      cleanup();
      resolve(data);
    }

    function collect(chunk: Buffer) {
      bytes += chunk.length;
      if (bytes > maximumBodySize) {
        cleanup();
        reject(new HttpError(413, 'body_too_large'));
        return;
      }
      data.push(chunk);
    }

    request.on('data', collect);
    request.on('end', finish);
    request.on('error', abort);
    request.on('aborted', abort);
  });
  try {
    const parsed: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Expected a JSON object');
    return parsed as Record<string, unknown>;
  } catch {
    throw new HttpError(400, 'invalid_json');
  }
}

export class RateLimit {
  private readonly windows = new Map<string, { until: number; used: number }>();
  private readonly allowance: number;
  private readonly windowMs: number;
  private readonly capacity: number;
  private nextSweep = 0;

  constructor(allowance: number, windowMs: number, capacity = 4096) {
    this.allowance = allowance;
    this.windowMs = windowMs;
    this.capacity = capacity;
  }

  take(key: string, now = Date.now()): boolean {
    if (now >= this.nextSweep) {
      for (const [address, window] of this.windows) {
        if (window.until <= now) this.windows.delete(address);
      }
      this.nextSweep = now + Math.min(30_000, this.windowMs);
    }
    const current = this.windows.get(key);
    if (current && current.until > now) {
      if (current.used >= this.allowance) return false;
      current.used++;
      return true;
    }
    if (!current && this.windows.size >= this.capacity) return false;
    this.windows.set(key, { used: 1, until: now + this.windowMs });
    return true;
  }
}
