import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../apps/web/out/', import.meta.url)).replace(/[\\/]$/, '');
await stat(resolve(root, 'vi/index.html'));
const types = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png',
}));
const headers = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
};
createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { ...headers, Allow: 'GET, HEAD' }).end();
    return;
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400, headers).end(); return; }
  if (pathname === '/') { response.writeHead(302, { ...headers, Location: '/vi/' }).end(); return; }
  const candidate = resolve(root, '.' + pathname);
  if (!candidate.startsWith(root + sep) || pathname.includes('\\') || pathname.includes('\0')) {
    response.writeHead(400, headers).end();
    return;
  }
  let status = 200;
  let path = candidate;
  let info;
  try {
    info = await stat(path);
    if (info.isDirectory()) {
      if (!pathname.endsWith('/')) { response.writeHead(308, { ...headers, Location: encodeURI(pathname) + '/' }).end(); return; }
      path = resolve(path, 'index.html');
      info = await stat(path);
    }
    if (!info.isFile()) throw new Error('Not a file');
  } catch {
    status = 404;
    path = resolve(root, '404.html');
    info = await stat(path);
  }
  response.writeHead(status, { ...headers, 'Content-Type': types.get(extname(path)) ?? 'application/octet-stream',
    'Content-Length': info.size, 'Cache-Control': status === 200 && pathname.startsWith('/_next/static/') ? 'public, max-age=31536000, immutable' : 'no-cache' });
  if (request.method === 'HEAD') response.end();
  else createReadStream(path).on('error', () => response.destroy()).pipe(response);
}).listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () => {
  console.log('DevToolBox static server ready');
});
