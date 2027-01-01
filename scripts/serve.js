// dist와 사업자번호 확인 함수를 로컬에서 함께 여는 작은 서버
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import status from '../api/status.js';
import week from '../api/week.js';

const root = path.resolve(process.env.DIST ?? 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const port = Number(process.env.PORT ?? 4175);
createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/api/week') return week(req, res);
  if (p === '/api/status') {
    let t = '';
    for await (const c of req) { t += c; if (t.length > 1000) break; }
    req.body = t;
    return status(req, res);
  }
  const file = path.join(root, p.endsWith('/') ? `${p}index.html` : p);
  const body = file.startsWith(root) && await readFile(file).catch(() => null);
  res.writeHead(body ? 200 : 404, { 'Content-Type': body ? types[path.extname(file)] ?? 'application/octet-stream' : types['.html'] });
  res.end(body || await readFile(path.join(root, '404.html')));
}).listen(port, () => console.log(`http://localhost:${port}/`));
