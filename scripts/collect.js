// 새 측정 주가 끝났는지 보고, 먼저 내는 업종의 질문과 AI 답을 받아 이 서비스가 쓰는 만큼만 data/weeks에 남기는 스크립트
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createClient } from '../src/genrank.js';
import { TRADES } from '../src/trades.js';
import { summarize } from '../src/answers.js';

const PER_CALL = 50;
const readJson = (f) => readFile(f, 'utf8').then(JSON.parse, () => null);
const saveJson = async (f, v) => { await mkdir('data/weeks', { recursive: true }); await writeFile(f, `${JSON.stringify(v, null, 1)}\n`); };

export async function collect(client, { log = console.log } = {}) {
  const { runs } = await client.get('/runs', { weeks: 4 });
  const week = runs.filter((r) => r.status === 'completed' && r.scope === 'national').map((r) => r.week_start).sort().at(-1);
  const file = `data/weeks/${week}.json`;
  if ((await readJson(file))?.complete) return { week, outcome: 'same' };

  const trade = new Map(); // 질문 → 업종
  for (const [key, t] of Object.entries(TRADES)) for (const root of t.roots) {
    const page = await client.get(`/categories/${root}/questions`, { limit: 200, offset: 0 }, { scope: week });
    for (const q of page.questions) if (q.status === 'active' && !trade.has(q.slug)) trade.set(q.slug, key);
  }
  const slugs = [...trade.keys()];
  log(`질문 ${slugs.length}개, 오늘 남은 건수 ${client.state.quotaLeft}`);
  const results = [];
  let complete = true;
  for (let i = 0; i < slugs.length; i += PER_CALL) {
    const batch = slugs.slice(i, i + PER_CALL);
    const left = client.state.quotaLeft;
    const body = await client.get('/questions/results', { slugs: batch.join(',') }, { scope: week, cachedOnly: left != null && left < batch.length });
    if (body) results.push(...body.results); else complete = false;
  }
  await saveJson(file, { ...summarize(results, { week, trade }), questionsTotal: slugs.length, complete, collectedAt: new Date().toISOString() });
  return { week, outcome: complete ? 'new' : 'partial' };
}

if (process.argv[1]?.endsWith('collect.js')) {
  const previous = await readJson('data/status.json');
  let status;
  try {
    status = await collect(createClient());
  } catch (e) {
    status = { week: previous?.week ?? null, outcome: 'error', code: e.code ?? 'UNKNOWN' };
    console.error(`받지 못했습니다: ${e.code ?? ''} ${e.message}`);
    process.exitCode = 1;
  }
  await saveJson('data/status.json', { ...status, checkedAt: new Date().toISOString() });
  console.log(status);
}
