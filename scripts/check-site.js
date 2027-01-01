// 만든 쪽마다 검색 노출에 필요한 것(제목, canonical, 공유 그림, 구조화 정보, 사이트맵, 링크)이 맞는지 보는 스크립트
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const dist = process.env.DIST ?? 'dist';
const problems = [];
const text = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c)).replace(/\s+/g, ' ');
const robots = await readFile(path.join(dist, 'robots.txt'), 'utf8');
const sitemapUrl = robots.match(/^Sitemap: (\S+)$/m)?.[1];
if (!sitemapUrl || /^Disallow:\s*\S/m.test(robots)) problems.push('robots.txt: 막는 줄이 있거나 사이트맵 주소가 없음');
const root = sitemapUrl.replace(/sitemap\.xml$/, '');
const base = new URL(root).pathname;
const inSitemap = [...(await readFile(path.join(dist, 'sitemap.xml'), 'utf8')).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
// 주소 → dist 안의 파일
const fileOf = (url) => { const p = decodeURIComponent(new URL(url, root).pathname); return p.startsWith(base) && path.join(dist, p.slice(base.length), p.endsWith('/') ? 'index.html' : ''); };

const files = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith('.html') && !/^t[\\/]/.test(f));
const seen = { title: new Map(), desc: new Map(), canonical: new Map() };
await Promise.all(files.map(async (f) => {
  const h = await readFile(path.join(dist, f), 'utf8');
  const bad = (m) => problems.push(`${f}: ${m}`);
  const pick = (re) => h.match(re)?.[1];
  const body = text(h.slice(h.indexOf('<body')));
  if (!/<html lang="ko"/.test(h)) bad('lang 없음');
  if ((h.match(/<h1>/g) ?? []).length !== 1) bad('h1이 하나가 아님');
  const image = pick(/property="og:image" content="([^"]+)"/);
  const png = image && await readFile(fileOf(image)).catch(() => null);
  if (!png || png.subarray(-8, -4).toString() !== 'IEND') bad('공유 그림이 없거나 잘림');
  for (const [, link] of h.matchAll(/(?:href|src)="(\/[^"#]*)/g)) { const to = fileOf(link); if (!to || !existsSync(to)) bad(`끊긴 링크 ${link}`); }
  if (/name="robots" content="noindex"/.test(h)) return;
  const canonical = pick(/rel="canonical" href="([^"]+)"/);
  if (!canonical || path.normalize(fileOf(canonical)) !== path.normalize(path.join(dist, f))) bad('canonical이 자기 주소가 아님');
  if (!inSitemap.includes(canonical)) bad('사이트맵에 없음');
  for (const [key, value] of Object.entries({ title: pick(/<title>([^<]+)/), desc: pick(/name="description" content="([^"]+)"/), canonical })) {
    if (!value) bad(`${key} 없음`);
    else if (seen[key].has(value)) bad(`${key}이 ${seen[key].get(value)}와 같음`);
    else seen[key].set(value, f);
  }
  if (body.length < 300) bad(`서버에서 나온 본문이 ${body.length}자뿐`);
  const ld = JSON.parse(pick(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) ?? 'null');
  if (!ld) return bad('구조화 정보 없음');
  const check = (o) => Object.entries(o).forEach(([k, v]) => {
    if (typeof v === 'object') check(v);
    else if (k === 'name' && !body.includes(v)) bad(`화면에 없는 말이 구조화 정보에 있음: ${v}`);
    else if (k === 'isBasedOn' && !h.includes(`href="${v}"`)) bad('화면에 없는 출처가 구조화 정보에 있음');
  });
  check(ld);
}));
if (new Set(inSitemap).size !== seen.canonical.size) problems.push(`사이트맵 ${inSitemap.length}개, 색인할 쪽 ${seen.canonical.size}개`);
console.log(`쪽 ${files.length}개, 색인할 쪽 ${seen.canonical.size}개, 문제 ${problems.length}개`);
if (problems.length) { console.error(problems.slice(0, 30).join('\n')); process.exitCode = 1; }
