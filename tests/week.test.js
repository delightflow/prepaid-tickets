// 새 측정 주 확인 함수가 끝난 주만 고르고, 적게 묻고, 막혔을 때 까닭을 알리는지 보는 시험
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../api/week.js';

const call = async (h) => { const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = JSON.parse(b); } }; await h({ method: 'GET' }, res); return res; };
const reply = (status, body) => ({ ok: status === 200, status, json: async () => body });

test('끝난 전국 측정 가운데 가장 새 주를 돌려주고, 여섯 시간 동안 다시 묻지 않는다', async () => {
  let n = 0, t = 0;
  const h = createHandler({ key: () => 'k', now: () => t, fetchImpl: async () => { n++; return reply(200, { runs: [{ status: 'running', scope: 'national', week_start: '2027-01-03' }, { status: 'completed', scope: 'national', week_start: '2026-12-27' }, { status: 'completed', scope: 'national', week_start: '2026-12-20' }] }); } });
  for (let i = 0; i < 5; i++) assert.deepEqual((await call(h)).body, { week: '2026-12-27' });
  assert.equal(n, 1);
  t = 7 * 3600_000;
  await call(h);
  assert.equal(n, 2);
});
test('키가 없거나 GenRank.com이 거절하거나 늦으면 오류 이름을 돌려주고 화면에 저장하지 않는다', async () => {
  const a = await call(createHandler({ key: () => undefined }));
  assert.deepEqual([a.statusCode, a.body.code, a.headers['Cache-Control']], [503, 'UNAVAILABLE', 'no-store']);
  const b = await call(createHandler({ key: () => 'k', fetchImpl: async () => reply(429, { code: 'RATE_LIMITED' }) }));
  assert.deepEqual([b.statusCode, b.body.code], [502, 'RATE_LIMITED']);
  const c = await call(createHandler({ key: () => 'k', fetchImpl: async () => { throw Object.assign(new Error('늦음'), { name: 'TimeoutError' }); } }));
  assert.equal(c.body.code, 'TIMEOUT');
});
