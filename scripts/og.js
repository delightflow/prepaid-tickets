// 쪽마다 제목과 금액을 뜯는 표 모양에 적은 공유 그림(PNG)을 그리는 함수
import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { renderAsync } from '@resvg/resvg-js';
import { esc } from '../src/view.js';

const wide = (s) => [...s].reduce((w, ch) => w + (ch.charCodeAt(0) > 255 ? 0.92 : 0.58), 0);
const wrap = (s, max) => s.split(' ').reduce((l, w) => {
  const t = l.at(-1) ? `${l.at(-1)} ${w}` : w;
  if (wide(t) > max && l.at(-1)) l.push(w); else l[l.length - 1] = t;
  return l;
}, ['']);

// 그리는 데 1초 넘게 걸리기도 해서, 같은 그림은 .cache에 둔 것을 다시 쓴다.
export async function ogPng({ og, font, name }) {
  const lines = og[0].split('\n').flatMap((x) => wrap(x, 13)).slice(0, 3);
  const notch = (x) => Array.from({ length: 8 }, (_, i) => `<circle cx="${x}" cy="${424 + i * 26}" r="8" fill="#0f5a4c"/>`).join('');
  const tickets = Array.from({ length: 7 }, (_, i) => { const x = 70 + i * 152; return `<rect x="${x}" y="410" width="148" height="220" fill="${i < 2 ? '#0b483d' : '#ff6a3d'}"/><text x="${x + 24}" y="482" font-size="56" fill="${i < 2 ? '#a9cbc2' : '#112b3c'}">${i + 1}</text>${notch(x)}`; }).join('') + notch(1134);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="IBM Plex Sans KR" font-weight="700"><rect width="1200" height="630" fill="#0f5a4c"/>
<text x="70" y="84" font-size="32" fill="#c7e0d9">${name}</text><text x="1130" y="84" text-anchor="end" font-size="26" fill="#c7e0d9">출처: GenRank.com</text>
${lines.map((t, i) => `<text x="68" y="${178 + i * 84}" font-size="72" fill="#fff">${esc(t)}</text>`).join('')}
${og[1] && lines.length < 3 ? `<text x="70" y="${178 + lines.length * 84}" font-size="40" fill="#fff">${esc(og[1])}</text>` : ''}${tickets}</svg>`;
  const kept = `.cache/og-${createHash('sha1').update(svg).digest('hex')}.png`;
  const old = await readFile(kept).catch(() => null);
  if (old) return old;
  const png = (await renderAsync(svg, { font: { fontFiles: [font], loadSystemFonts: false, defaultFontFamily: 'IBM Plex Sans KR' } })).asPng();
  await writeFile(`${kept}.part`, png); // 쓰다가 끊겨도 잘린 그림이 남지 않게 다 쓴 뒤에 이름을 바꾼다
  await rename(`${kept}.part`, kept);
  return png;
}
