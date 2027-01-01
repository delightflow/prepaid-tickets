// data/companies.json의 숫자를 DART 원문의 표 줄과 하나씩 다시 맞춰 보고 대조표를 출력하는 스크립트
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { document, number, rows } from '../src/dart.js';
import { won } from '../src/money.js';

const companies = JSON.parse(await readFile('data/companies.json', 'utf8'));
await mkdir('.cache/dart', { recursive: true });
const plain = (x) => x.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
let wrong = 0;
const lines = await Promise.all(companies.map(async (c) => {
  const a = c.ahead;
  const file = `.cache/dart/${a.report}.xml`;
  const xml = await readFile(file, 'utf8').catch(async () => { const t = await document(a.report); await writeFile(file, t); return t; });
  return a.accounts.map((x) => {
    const want = (x.row ?? x.name).replace(/\s/g, '');
    const cell = (v) => (v === 0 ? '-' : v.toLocaleString('ko-KR'));
    // 같은 줄 안에 계정 이름, 올해 금액, 한 해 전 금액이 차례로 있어야 맞은 것으로 본다.
    const hit = [...xml.matchAll(/<TR[\s\S]*?<\/TR>/gi)].find((m) => { const y = rows(m[0])[0] ?? []; return (y[0] ?? '').replace(/\s/g, '') === want && y.includes(cell(x.now)) && y.indexOf(cell(x.before), y.indexOf(cell(x.now)) + 1) > 0; });
    const table = hit && xml.lastIndexOf('<TABLE', hit.index);
    const head = hit ? plain(xml.slice(Math.max(0, table - 2500), table)) : '';
    const unit = head.match(/단위\s*:?\s*(천원|백만원|원)/g)?.at(-1) ?? '단위 못 찾음';
    const ok = Boolean(hit) && /단위\s*:?\s*원/.test(unit) && number(cell(x.now) === '-' ? '0' : cell(x.now)) === x.now;
    if (!ok) wrong++;
    return `| ${c.brands.join(', ')} | ${c.corp} | ${hit ? rows(hit[0])[0].join(' / ') : '원문에서 못 찾음'} | ${won(x.now)} | ${won(x.before)} | ${unit} | ${a.report} | ${ok ? '맞음' : '다름'} |`;
  });
}));
console.log(`| 브랜드 | 법인 | 원문 줄 | 화면 2025년 말 | 화면 2024년 말 | 원문 단위 | DART 접수번호 | 결과 |\n|---|---|---|---|---|---|---|---|\n${lines.flat().join('\n')}`);
if (wrong) { console.error(`맞지 않는 줄 ${wrong}개`); process.exitCode = 1; }
