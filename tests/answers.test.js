// AI 답에서 문장을 나누고 환불·선납·폐업 이야기를 세는 규칙 시험 (답 글은 시험용으로 지어낸 것)
import test from 'node:test';
import assert from 'node:assert/strict';
import { sentences, summarize } from '../src/answers.js';

test('출처 목록과 표, 주소는 문장에서 빠진다', () => {
  const s = sentences('**가나짐**은 24시간 엽니다. 환불 규정을 확인하세요.\n| 이름 | 환불 |\n- [안내](https://x.test/환불) 참고\n\n출처:\n환불 안내 https://x.test');
  assert.deepEqual(s, ['가나짐은 24시간 엽니다.', '환불 규정을 확인하세요.', '안내 참고']);
});

test('답 하나는 문장이 여럿이어도 한 번만 세고, 이름은 답마다 한 번 센다', () => {
  const answer = (model_id, response_text, entities = []) => ({ model_id, response_text, entities });
  const a = { slug: 'a', name: '가나짐', role: 'answer' };
  const r = summarize([{ question: { slug: 'q', text: '헬스장 추천' }, models: [{ model_id: 'm', name: '모델' }], responses: [
    answer('m', '환불 규정을 먼저 확인하세요. 위약금도 꼭 물어보세요.', [a, a]),
    answer('m', '시설이 넓습니다.', [a, { slug: 's', name: '출처', role: 'source' }]),
    answer('m', '', [a]),
  ] }], { week: '2026-12-27', trade: new Map([['q', 'gym']]) });
  assert.deepEqual(r.counts.gym, { answers: 2, any: 1, back: 1, ahead: 0, guard: 0 });
  assert.deepEqual(r.questions[0].brands, [{ slug: 'a', name: '가나짐', n: 2 }]);
  assert.equal(r.said.length, 2);
  assert.equal(r.said[0].model, '모델');
});
