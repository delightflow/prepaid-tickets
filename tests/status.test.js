// 사업자번호 확인 함수의 저장, 횟수 제한, 오류 처리를 확인하는 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../api/status.js';

const B = '1248100998';
const ask = async (h, b, ip = '1') => { const r = { setHeader() {}, end(t) { this.body = JSON.parse(t); } }; await h({ method: 'POST', headers: { 'x-forwarded-for': ip }, body: { b } }, r); return [r.statusCode, r.body]; };
const ok = (x) => async () => new Response(JSON.stringify({ data: [x] }));

test('같은 번호는 저장한 답을 쓰고 키를 돌려주지 않는다', async () => {
  let calls = 0;
  const h = createHandler({ key: () => 'SECRET', fetchImpl: async () => { calls++; return ok({ b_stt_cd: '01', tax_type: '부가가치세 일반과세자', end_dt: '' })(); } });
  assert.deepEqual(await ask(h, B), [200, { state: '01', tax: '부가가치세 일반과세자', end: '' }]);
  await ask(h, B);
  assert.equal(calls, 1);
});
test('틀린 번호는 묻지 않고, 1분에 여섯 번을 넘으면 막는다', async () => {
  const h = createHandler({ key: () => 'k', fetchImpl: ok({ b_stt_cd: '03', tax_type: '폐업자', end_dt: '20260101' }) });
  assert.equal((await ask(h, '123'))[0], 400);
  for (let i = 0; i < 6; i++) assert.equal((await ask(h, B))[0], 200);
  assert.equal((await ask(h, B))[0], 429);
  assert.equal((await ask(h, B, '2'))[0], 200);
});
test('키가 없거나 국세청이 답하지 않으면 오류로 알린다', async () => {
  assert.equal((await ask(createHandler({ key: () => '' }), B))[0], 503);
  assert.equal((await ask(createHandler({ key: () => 'k', fetchImpl: async () => { throw new Error('x'); } }), B))[0], 502);
  assert.deepEqual(await ask(createHandler({ key: () => 'k', fetchImpl: ok({ b_stt_cd: '', tax_type: '국세청에 등록되지 않은' }) }), B), [200, { state: 'none', tax: '', end: '' }]);
});
