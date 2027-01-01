// 먼저 내는 업종 목록. 공식 수치 대조를 마친 업종만 싣는다.
export const TRADES = {
  gym: { name: '헬스장·PT', word: '회원권', unit: '달', count: '몇 달치', roots: ['services-fitness-gyms', 'services-fitness-pt', 'services-fitness-yoga'], sample: [1200000, 12, 4] },
  class: { name: '학원·강의', word: '수강료', unit: '달', count: '몇 달치', roots: ['services-education-certification', 'services-education-test-prep', 'services-education-english', 'services-education-language', 'services-education-online', 'services-education-coding'], sample: [1800000, 6, 2] },
  funeral: { name: '상조', word: '상조 부금', unit: '번', count: '몇 번에', roots: ['services-care-funeral'], sample: [4800000, 120, 30] },
  match: { name: '결혼정보', word: '가입비', unit: '번', count: '만남 몇 번', roots: ['services-events-matchmaking'], sample: [3600000, 6, 2] },
};
