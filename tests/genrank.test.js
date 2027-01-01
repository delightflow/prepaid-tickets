// API 호출기의 저장, 재시도, 오류 처리와 키 숨김을 확인하는 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createClient } from '../src/genrank.js';

const reply = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers });
const make = async (queue) => {
  const seen = [];
  const slept = [];
  const c = createClient({ key: 'grk_test', perMinute: 1e9, cacheDir: await mkdtemp(path.join(os.tmpdir(), 'gr-')), sleep: async (ms) => slept.push(ms), fetchImpl: async (u, o) => { seen.push([u, o.headers.Authorization]); return queue.shift()(); } });
  return { c, seen, slept };
};
test('한 번 받은 응답은 저장한 것을 쓴다', async () => {
  const { c, seen } = await make([() => reply(200, { ok: 1 }, { 'X-Quota-Remaining': '7' })]);
  await c.get('/x', { a: 1 }, { scope: 'w' });
  assert.deepEqual(await c.get('/x', { a: 1 }, { scope: 'w' }), { ok: 1 });
  assert.equal(seen.length, 1);
  assert.equal(c.state.quotaLeft, 7);
  assert.equal(await c.get('/y', {}, { scope: 'w', cachedOnly: true }), null);
});
test('분당 한도는 기다렸다 다시 부르고 하루 한도는 바로 알린다', async () => {
  const a = await make([() => reply(429, { code: 'RATE_LIMITED' }, { 'Retry-After': '23' }), () => reply(200, { ok: 1 })]);
  await a.c.get('/x');
  assert.deepEqual(a.slept.filter((x) => x > 1), [23000]);
  const b = await make([() => reply(429, { code: 'QUOTA_EXCEEDED', error: '다 씀' })]);
  await assert.rejects(b.c.get('/x'), (e) => e.code === 'QUOTA_EXCEEDED' && !e.message.includes('grk_'));
});
test('키가 없으면 부르지 않고 알린다', () => assert.throws(() => createClient({ key: '' }), /GENRANK_API_KEY/));
