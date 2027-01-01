// 화면 조각이 계산 결과를 바르게 옮기는지 보는 시험
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { plan } from '../src/money.js';
import { bookHtml, boxHtml, esc, resultHtml, subject, ticketsHtml, todosHtml } from '../src/view.js';

test('주홍 표는 아직 못 받은 몫이다', () => {
  const live = (html) => (html.match(/class="t"/g) ?? []).length;
  assert.equal(live(ticketsHtml(plan({ trade: 'gym', amount: 1200000, months: 12, used: 4 }))), 8);
  assert.equal(live(ticketsHtml(plan({ trade: 'funeral', amount: 4800000, months: 120, used: 30 }))), 30);
});
test('이름의 꺾쇠는 글자로만 나온다', () => {
  const data = { week: '2026-12-27', models: 6, trades: { gym: { answers: 1, back: 0, list: [{ name: '<img>', n: 1, says: { text: '<img>', model: '<img>', question: 'q' } }] } } };
  assert.ok(!boxHtml({ trade: 'gym', amount: 1, months: 1 }, { data, name: '<img>' }).includes('<img>'));
  assert.equal(esc('<'), '&#60;');
});
test('금액이 비면 0원 대신 넣으라고 말한다', () => { const p = plan({ trade: 'gym', amount: 0, months: 12 }); assert.match(resultHtml(p), /넣어 주세요/); assert.equal(todosHtml(p), ''); });
test('조사', () => { assert.equal(subject('듀오정보 주식회사'), '듀오정보 주식회사가'); assert.equal(subject('주식회사 에듀윌'), '주식회사 에듀윌이'); });
test('회사 수치는 계정 합과 같고 기준일, 별도 여부, 원문 링크가 함께 나온다', async () => {
  for (const c of JSON.parse(await readFile('data/companies.json', 'utf8'))) {
    assert.equal(c.ahead.accounts.reduce((a, x) => a + x.now, 0), c.ahead.now);
    assert.equal(c.ahead.accounts.reduce((a, x) => a + x.before, 0), c.ahead.before);
    const h = bookHtml(c);
    for (const t of ['2025년 12월 31일', '별도', `rcpNo=${c.ahead.report}`, c.ahead.now.toLocaleString('ko-KR')]) assert.ok(h.includes(t), t);
  }
});
