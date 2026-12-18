export interface Config {
  databaseUrl: string;
  host: string;
  port: number;
  publicOrigin: string;
  secureCookies: boolean;
}

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is required');
  const db = new URL(databaseUrl);
  if (!['postgres:', 'postgresql:'].includes(db.protocol)) throw new Error('DATABASE_URL must use PostgreSQL');

  const publicOrigin = env.PUBLIC_ORIGIN ?? 'http://localhost:8787';
  const url = new URL(publicOrigin);
  const localhost = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.origin !== publicOrigin || (url.protocol !== 'https:' && !(localhost && url.protocol === 'http:'))) {
    throw new Error('PUBLIC_ORIGIN must be an exact HTTPS origin or a localhost HTTP origin');
  }

  const port = Number(env.PORT ?? '8787');
  if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error('PORT is invalid');
  const host = env.HOST ?? '127.0.0.1';
  if (url.protocol === 'http:' && !['127.0.0.1', '::1', 'localhost'].includes(host)) {
    throw new Error('Local HTTP requires a loopback listener');
  }

  return { databaseUrl, publicOrigin, port, host, secureCookies: url.protocol === 'https:' };
}
