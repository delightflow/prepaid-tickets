// 화면 조각이 계산 결과를 바르게 옮기는지 보는 시험
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { plan } from '../src/money.js';
import { askHtml, bookHtml, boxHtml, corpHtml, esc, inBook, liveHtml, resultHtml, sayHtml, subject, ticketsHtml, todosHtml } from '../src/view.js';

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
test('할부가 남았을 때는 이미 낸 돈, 남은 할부, 정산 뒤 돈을 나눠 적는다', () => {
  const h = (o) => resultHtml(plan({ trade: 'gym', amount: 1200000, months: 12, ...o }));
  const a = h({ used: 7, pay: 12 });
  for (const t of ['이미 낸 돈</th><td>80만 원', '쓴 몫</th><td>− 70만 원', '− 12만 원', '<b>2만 원</b>을 더 냅니다', '남은 할부</th><td>40만 원', '카드사마다 다를 수']) assert.ok(a.includes(t), t);
  assert.ok(!a.includes('38만 원'));
  assert.match(h({ used: 4, pay: 6 }), /<b>48만 원<\/b>을 돌려받습니다/);
  assert.match(h({ used: 7 }), /<b>38만 원<\/b>을 돌려받는 것이 기준/);
  assert.match(h({ used: 11 }), /<b>2만 원<\/b>을 더 냅니다/);
  assert.match(resultHtml(plan({ trade: 'class', amount: 1800000, months: 6, used: 6, pay: 12 })), /남은 할부금 <b>75만 원<\/b>은 계속/);
});
test('조사', () => { assert.equal(subject('듀오정보 주식회사'), '듀오정보 주식회사가'); assert.equal(subject('주식회사 에듀윌'), '주식회사 에듀윌이'); });
test('회사 수치는 계정 합과 같고 기준일, 별도 여부, 원문 링크가 함께 나온다', async () => {
  for (const c of JSON.parse(await readFile('data/companies.json', 'utf8'))) {
    assert.equal(c.ahead.accounts.reduce((a, x) => a + x.now, 0), c.ahead.now);
    assert.equal(c.ahead.accounts.reduce((a, x) => a + x.before, 0), c.ahead.before);
    const h = bookHtml(c);
    for (const t of ['2025년 12월 31일', '별도', `rcpNo=${c.ahead.report}`, c.ahead.now.toLocaleString('ko-KR')]) assert.ok(h.includes(t), t);
  }
});

const spoany = { name: '가나짐', slug: 'a', n: 3, c: { corp: '주식회사 가나', now: 300, rows: [['선수금', 100], ['선수금(이연매출)', 200]], report: '1', date: '2025년 12월 31일' } };
const data = { week: '2026-12-27', models: 6, trades: { gym: { answers: 10, book: 0, list: [spoany, { name: '다라짐', slug: 'b', n: 2 }] } } };
test('부채 칸과 매출 칸을 더하면 늘 낸 돈이고, 할부여도 장부는 같다', () => {
  for (const pay of [1, 3, 12]) for (let used = 0; used <= 12; used++) { const p = plan({ trade: 'gym', amount: 1200000, months: 12, used, pay }); assert.equal(inBook(p) + p.got, 1200000); }
  const save = plan({ trade: 'funeral', amount: 4800000, months: 120, used: 12 });
  assert.deepEqual([inBook(save), save.got], [480000, 0]);
  assert.match(liveHtml(plan({ trade: 'gym', amount: 1200000, months: 12, used: 3 })), /매출[\s\S]*300,000원[\s\S]*부채[\s\S]*900,000원/);
  assert.match(liveHtml(plan({ trade: 'gym', amount: 1200000, months: 12 }), 0.5), /매출[\s\S]*>0원[\s\S]*600,000원/);
});
test('장부의 회사 줄에는 원문 링크가 붙고, 잇지 못한 곳은 그렇다고 적는다', () => {
  const h = boxHtml({ trade: 'gym', amount: 1200000, months: 12 }, { data });
  assert.match(h, /가나짐<\/span><span class="num">300원<\/span><span class="seen">AI 답 3개 [\s\S]*?\/e\/a"[^>]*>GenRank\.com 12월 27일 주[\s\S]*?선수금 <a[^>]*rcpNo=1/);
  assert.match(h, /다라짐<\/span><span class="num">공시와 잇지 못함/);
  assert.match(corpHtml(plan({ trade: 'gym', amount: 1, months: 1 }), { name: '다라짐' }), /잇지 못했습니다/);
});
test('AI 답의 숫자 옆에는 GenRank.com의 그 쪽과 측정 주가 붙는다', () => {
  const h = sayHtml('gym', data.trades.gym, spoany, data.week);
  assert.match(h, /10개 가운데[\s\S]*?<b>0개<\/b>[\s\S]*?genrank\.com\/ko-kr\/c\/services-fitness-gyms"[^>]*>GenRank\.com 12월 27일 주/);
  assert.match(h, /genrank\.com\/ko-kr\/e\/a"[^>]*>GenRank\.com 12월 27일 주/);
});
test('금액을 비우면 물어볼 말 대신 넣으라고 적는다', () => assert.match(askHtml(plan({ trade: 'gym', amount: 0, months: 12 })), /먼저 낼 돈을 넣어 주세요/));
