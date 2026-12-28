// Phục vụ bản build tĩnh của UI cho bộ E2E thật, cùng cách nginx làm ở image (deploy/nginx/default.conf):
// đường dẫn không phải tệp trả index.html, /config.js sinh lúc chạy để trỏ tới API thật.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '../../dist/e2e-real/browser');
const { E2E_API_URL: apiUrl, E2E_UI_PORT: port } = process.env;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

if (!existsSync(join(root, 'index.html'))) {
  console.error('[e2e:real] Chưa có bản build UI. Chạy: npm run e2e:real:build');
  process.exit(1);
}

createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  if (path === '/config.js') {
    response.writeHead(200, { 'Content-Type': CONTENT_TYPES['.js'], 'Cache-Control': 'no-store' });
    response.end(`globalThis.APP_CONFIG = ${JSON.stringify({ serverUrl: apiUrl, serverFileUrl: apiUrl })};`);
    return;
  }
  const file = extname(path) ? join(root, path) : join(root, 'index.html');
  if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'Content-Type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
}).listen(Number(port), 'localhost');
