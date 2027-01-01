// 먼저 낸 돈 계산, 환급 기준, 할 일이 바뀌는지, 사업자번호 검산을 확인하는 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { big, bizNumber, clean, plan, short, todos } from '../src/money.js';

const gym = { trade: 'gym', amount: 1200000, months: 12 };
test('헬스장은 쓴 기간과 위약금 10%를 빼고 돌려받는다', () => {
  const p = plan({ ...gym, used: 4 });
  assert.deepEqual([p.per, p.got, p.ahead, p.back.amount, p.back.fee], [100000, 400000, 800000, 680000, 120000]);
  assert.equal(plan({ ...gym, used: 0 }).back.amount, 1080000);
  assert.equal(plan({ ...gym, used: 11 }).back.amount, 0);
  assert.equal(plan({ ...gym, used: 12 }).back, null);
});
test('할부로 내면 냈지만 못 받은 몫이 줄고 안 낸 돈이 남는다', () => {
  const p = plan({ ...gym, used: 4, pay: 12 });
  assert.deepEqual([p.paid, p.ahead, p.unpaid, p.card], [500000, 100000, 700000, true]);
  assert.equal(plan({ ...gym, used: 4, pay: 3 }).unpaid, 0);
  assert.equal(plan({ trade: 'gym', amount: 190000, months: 3, pay: 3 }).card, false);
});
test('학원은 시작 전이면 모두, 그 뒤에는 남은 달을 모두 돌려받는다', () => {
  const c = { trade: 'class', amount: 1800000, months: 6 };
  assert.deepEqual([0, 2, 5].map((used) => plan({ ...c, used }).back.amount), [1800000, 1200000, 300000]);
  assert.equal(plan({ ...c, used: 6 }).back, null);
});
test('결혼정보는 만나기 전 90%, 만난 뒤 80%에 남은 횟수의 비율을 곱한다', () => {
  const m = { trade: 'match', amount: 3600000, months: 6 };
  assert.deepEqual([0, 1, 3].map((used) => plan({ ...m, used }).back.amount), [3240000, 2400000, 1440000]);
});
test('상조 해약환급금은 소비자분쟁해결기준의 계산표(10년, 월 3만 원)와 같다', () => {
  const back = (used) => plan({ trade: 'funeral', amount: 3600000, months: 120, used }).back.amount;
  assert.deepEqual([1, 9, 10, 12, 20, 24].map(back), [0, 0, 7500, 63000, 285000, 396000]);
  const s = plan({ trade: 'funeral', amount: 4800000, months: 120, used: 30 });
  assert.deepEqual([s.ahead, s.unpaid], [1200000, 0]);
});
test('금액, 개월 수, 업종, 결제 방법, 고른 곳에 따라 할 일이 달라진다', () => {
  const ids = (o, pick) => todos(plan(o), pick).map((t) => t.id).join();
  assert.equal(ids(gym), 'split,gym,part,ask');
  assert.equal(ids({ ...gym, pay: 6 }), 'refuse,gym,part,ask');
  assert.equal(ids({ ...gym, amount: 150000, months: 3 }), 'small,gym,ask');
  assert.equal(ids({ trade: 'class', amount: 1800000, months: 6 }), 'split,class,part,ask');
  assert.equal(ids({ trade: 'match', amount: 3600000, months: 6, pay: 6 }), 'split,match,ask');
  assert.equal(ids({ trade: 'funeral', amount: 4800000, months: 120 }), 'keep,cancel,ask');
  assert.equal(ids(gym, { name: '가나짐' }), 'number,split,gym,part,ask');
  assert.equal(ids(gym, { name: '가나짐', c: { biz: '1248100998' } }), 'same,split,gym,part,ask');
});
test('카드 할부는 20만 원부터, 3회부터', () => {
  const card = (amount, pay) => plan({ trade: 'gym', amount, months: 12, pay }).card;
  assert.deepEqual([card(200000, 3), card(199999, 3), card(200000, 1)], [true, false, false]);
});
test('이상한 값도 계산할 수 있는 값으로 바꾼다', () => {
  assert.deepEqual(clean({ amount: NaN, months: -3, used: 99, pay: 5, trade: 'x' }), { trade: 'gym', amount: 0, months: 1, used: 1, pay: 1 });
});
test('사업자번호 검산과 돈 읽기', () => {
  assert.equal(bizNumber('124-81-00998'), '1248100998');
  assert.equal(bizNumber('124-81-00997'), null);
  assert.equal(bizNumber('1234'), null);
  assert.deepEqual([big(2911870189250), big(25422818647), short(685000), short(800000), short(9500)], ['2조 9,119억 원', '254억 원', '68만 5,000원', '80만 원', '9,500원']);
});
