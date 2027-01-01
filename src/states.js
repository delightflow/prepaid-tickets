// 자료가 늦거나 없을 때 화면에 적는 말 (빌드와 브라우저가 함께 쓴다)
export const FRESH = {
  kept: (week) => `AI 답 ${week}`,
  latest: (week) => `AI 답 ${week}, 지금 가장 새 자료`,
  newer: (week) => `${week} 측정이 새로 나왔습니다. 옮겨 오기 전이라 저장해 둔 주를 보여 드립니다.`,
  slow: 'GenRank.com의 답이 늦습니다. 저장해 둔 주를 먼저 보여 드립니다.',
  error: (code) => `GenRank.com에 새 주가 있는지 묻지 못했습니다(${code}). 저장해 둔 주를 보여 드립니다.`,
};
export const NONE = (q) => `‘${q}’은 이번 주 AI 답에서 찾지 못했습니다. 다른 이름으로 찾거나, 계약서의 사업자등록번호로 확인해 보세요.`;
