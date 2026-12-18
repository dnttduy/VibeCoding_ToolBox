import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Pool } from 'pg';
import { deleteAccount, getAuthorization, login, logout, register, requireAccount, updateProfile } from './accounts.ts';
import { getAvailability, getFlags, getOverview, getToolInventory, requirePermission, setEnabled } from './admin.ts';
import type { Config } from './config.ts';
import {
  HttpError, normalizeEmail, parseDisplayName, parsePassword, RateLimit, readBody, readToken,
  requireOrigin, setSessionCookie,
} from './security.ts';
import {
  addFavorite, exportAccount, getPreferences, listEntitlements, listFavorites, listRecent,
  parsePreferences, recordRecent, removeFavorite, updatePreferences,
} from './workspace.ts';

function json(response: ServerResponse, status: number, payload: unknown) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; sandbox",
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}

function parseEnabled(body: Record<string, unknown>): boolean {
  if (typeof body.enabled !== 'boolean') throw new HttpError(400, 'invalid_enabled');
  return body.enabled;
}

type HttpConfig = Pick<Config, 'publicOrigin' | 'secureCookies'>;

export function createPlatformServer(pool: Pool, config: HttpConfig) {
  const traffic = new RateLimit(240, 60_000);
  const authAttempts = new RateLimit(20, 900_000);
  let activePasswordOps = 0;

  async function limitedPasswordOperation<T>(address: string, action: () => Promise<T>): Promise<T> {
    if (!authAttempts.take(address)) throw new HttpError(429, 'auth_rate_limited');
    if (activePasswordOps >= 4) throw new HttpError(503, 'auth_busy');
    activePasswordOps++;
    try {
      return await action();
    } finally {
      activePasswordOps--;
    }
  }

  async function handle(request: IncomingMessage, response: ServerResponse) {
    const method = request.method ?? '';
    const target = request.url ?? '';
    if (!target.startsWith('/') || target.startsWith('//')) throw new HttpError(400, 'invalid_path');
    const pathname = target.split('?')[0];
    const route = `${method} ${pathname}`;
    const address = request.socket.remoteAddress ?? 'unknown';
    if (!traffic.take(address)) throw new HttpError(429, 'rate_limited');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) requireOrigin(request, config.publicOrigin);
    const token = readToken(request.headers.cookie, config.secureCookies);
    const respond = (status: number, payload: unknown) => json(response, status, payload);

    switch (route) {
      case 'GET /api/health': {
        try {
          const result = await pool.query('SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1');
          if (!result.rowCount) throw new Error('No installed migration');
          return respond(200, { status: 'ready', schemaVersion: result.rows[0].version });
        } catch {
          throw new HttpError(503, 'db_unavailable');
        }
      }
      case 'GET /api/tools/availability':
        return respond(200, await getAvailability(pool));
      case 'POST /api/auth/register':
      case 'POST /api/auth/login': {
        const body = await readBody(request);
        const isRegistration = route.endsWith('register');
        const email = normalizeEmail(body.email);
        const password = parsePassword(body.password, isRegistration);
        const session = await limitedPasswordOperation(address, () => isRegistration
          ? register(pool, email, password, parseDisplayName(body.display_name), token)
          : login(pool, email, password, token));
        response.setHeader('Set-Cookie', setSessionCookie(session.token, config.secureCookies));
        return respond(isRegistration ? 201 : 200, session.account);
      }
      case 'POST /api/auth/logout':
        await logout(pool, token);
        response.setHeader('Set-Cookie', setSessionCookie('', config.secureCookies));
        return respond(200, { signedOut: true });
    }

    if (!/^\/api\/(?:me(?:\/|$)|admin\/)/.test(pathname)) throw new HttpError(404, 'not_found');
    const account = await requireAccount(pool, token);
    const id = account.id;

    switch (route) {
      case 'GET /api/me': {
        const [authorization, entitlements] = await Promise.all([
          getAuthorization(pool, id),
          listEntitlements(pool, id),
        ]);
        return respond(200, { account, ...authorization, entitlements });
      }
      case 'PATCH /api/me': {
        const body = await readBody(request);
        return respond(200, await updateProfile(pool, id, parseDisplayName(body.display_name)));
      }
      case 'DELETE /api/me': {
        const body = await readBody(request);
        await limitedPasswordOperation(address, () => deleteAccount(pool, id, parsePassword(body.password)));
        response.setHeader('Set-Cookie', setSessionCookie('', config.secureCookies));
        return respond(200, { deleted: true });
      }
      case 'GET /api/me/export': {
        const data = await exportAccount(pool, account);
        response.setHeader('Content-Disposition', 'attachment; filename="devtoolbox-account.json"');
        return respond(200, data);
      }
      case 'GET /api/me/preferences':
        return respond(200, await getPreferences(pool, id));
      case 'PUT /api/me/preferences': {
        const body = await readBody(request);
        return respond(200, await updatePreferences(pool, id, parsePreferences(body)));
      }
      case 'GET /api/me/favorites':
        return respond(200, await listFavorites(pool, id));
      case 'GET /api/me/recent':
        return respond(200, await listRecent(pool, id));
      case 'GET /api/admin/overview':
        await requirePermission(pool, id, 'admin.read');
        return respond(200, await getOverview(pool));
      case 'GET /api/admin/tools':
        await requirePermission(pool, id, 'admin.read');
        return respond(200, await getToolInventory(pool));
      case 'GET /api/admin/flags':
        await requirePermission(pool, id, 'admin.read');
        return respond(200, await getFlags(pool));
    }

    const favoritePath = /^\/api\/me\/favorites\/([1-9][0-9]{0,2})$/.exec(pathname);
    if (favoritePath && ['PUT', 'DELETE'].includes(method)) {
      const toolId = Number(favoritePath[1]);
      if (method === 'PUT') await addFavorite(pool, id, toolId);
      else await removeFavorite(pool, id, toolId);
      return respond(200, { favorited: method === 'PUT' });
    }

    const recentPath = /^\/api\/me\/recent\/([1-9][0-9]{0,2})$/.exec(pathname);
    if (recentPath && method === 'PUT') {
      await recordRecent(pool, id, Number(recentPath[1]));
      return respond(200, { updated: true });
    }

    const adminToolPath = /^\/api\/admin\/tools\/([1-9][0-9]{0,2})$/.exec(pathname);
    if (adminToolPath && method === 'PATCH') {
      const enabled = parseEnabled(await readBody(request));
      return respond(200, await setEnabled(pool, id, 'tool', Number(adminToolPath[1]), enabled));
    }

    const adminFlagPath = /^\/api\/admin\/flags\/([a-z][a-z._]{0,63})$/.exec(pathname);
    if (adminFlagPath && method === 'PATCH') {
      const enabled = parseEnabled(await readBody(request));
      return respond(200, await setEnabled(pool, id, 'flag', adminFlagPath[1], enabled));
    }

    throw new HttpError(404, 'not_found');
  }

  return createServer({
    requestTimeout: 15_000,
    headersTimeout: 10_000,
    keepAliveTimeout: 5_000,
    maxHeaderSize: 8192,
    requireHostHeader: true,
  }, (request, response) => {
    handle(request, response).catch((error: unknown) => {
      if (response.destroyed || response.writableEnded) return;
      request.resume();
      if (error instanceof HttpError) {
        if (error.status === 429) response.setHeader('Retry-After', error.code === 'auth_rate_limited' ? '900' : '60');
        json(response, error.status, { error: error.code });
      } else {
        console.error('platform_request_failed');
        json(response, 500, { error: 'internal_error' });
      }
    });
  });
}
