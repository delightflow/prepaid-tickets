// AI 답에서 문장을 나누고 환불·선납·폐업 이야기를 세는 규칙 시험 (답 글은 시험용으로 지어낸 것)
import test from 'node:test';
import assert from 'node:assert/strict';
import { sentences, summarize, WORDS } from '../src/answers.js';

test('출처 목록과 표, 주소는 문장에서 빠진다', () => {
  const s = sentences('**가나짐**은 24시간 엽니다. [1, 2] 환불 규정을 확인하세요. (x.co.kr)\n| 이름 | 환불 |\n- [안내](https://x.test/환불) 참고\n\n출처:\n환불 안내 https://x.test');
  assert.deepEqual(s, ['가나짐은 24시간 엽니다.', '환불 규정을 확인하세요.', '안내 참고']);
});

test('곳마다 싣는 말은 값, 계약, 지점 이야기만 고르고 없으면 비운다', () => {
  const says = (text) => summarize([{ question: { slug: 'q', text: '' }, models: [], responses: [{ model_id: 'm', response_text: text, entities: [{ slug: 'a', name: '가나짐', role: 'answer' }, { slug: 'b', name: '다라짐', role: 'answer' }] }] }], { week: 'w', trade: new Map([['q', 'gym']]) }).questions[0].brands[0].says?.text;
  assert.equal(says('가나짐은 여러 질문에서 함께 언급돼요. 가나짐은 전국에 지점이 120곳 있어요. 가나짐은 회원권을 석 달부터 끊을 수 있어요.'), '가나짐은 회원권을 석 달부터 끊을 수 있어요.');
  assert.equal(says('가나짐은 분위기가 좋은 곳으로 추천돼요. 가나짐은 다라짐보다 지점이 많아요.'), undefined);
});
test('답 하나는 문장이 여럿이어도 한 번만 세고, 이름은 답마다 한 번 센다', () => {
  const answer = (model_id, response_text, entities = []) => ({ model_id, response_text, entities });
  const a = { slug: 'a', name: '가나짐', role: 'answer' };
  const r = summarize([{ question: { slug: 'q', text: '헬스장 추천' }, models: [{ model_id: 'm', name: '모델' }], responses: [
    answer('m', '환불 규정을 먼저 확인하세요. 위약금도 꼭 물어보세요.', [a, a]),
    answer('m', '시설이 넓습니다.', [a, { slug: 's', name: '출처', role: 'source' }]),
    answer('m', '', [a]),
  ] }], { week: '2026-12-27', trade: new Map([['q', 'gym']]) });
  assert.deepEqual(r.counts.gym, { answers: 2, any: 1, check: 1, rate: 0, book: 0, loosely: 0, back: 1, ahead: 0, guard: 0 });
  assert.deepEqual(r.questions[0].brands, [{ slug: 'a', name: '가나짐', n: 2 }]);
  assert.equal(r.said.length, 2);
  assert.equal(r.said[0].model, '모델');
});
test('먼저 낸 돈을 가리키는 낱말은 모두 세고, 풀어 쓴 말은 따로 센다', () => {
  const count = (text) => { const c = summarize([{ question: { slug: 'q', text: '' }, models: [], responses: [{ model_id: 'm', response_text: text, entities: [] }] }], { week: 'w', trade: new Map([['q', 'gym']]) }).counts.gym; return [c.book, c.loosely]; };
  for (const w of WORDS) assert.deepEqual(count(`등록할 때 ${w} 이야기를 물어보세요.`), [1, 0], w);
  assert.deepEqual(count('수강료를 먼저 내고 나중에 돌려받습니다.'), [0, 1]);
  assert.deepEqual(count('선수 출신 금메달리스트가 가르칩니다.'), [0, 0]);
});
