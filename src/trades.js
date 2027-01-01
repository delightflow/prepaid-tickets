// 먼저 내는 업종 목록. 공식 수치 대조를 마친 업종만 싣는다.
export const TRADES = {
  gym: { name: '헬스장·PT', word: '회원권', unit: '달', count: '몇 달치', roots: ['services-fitness-gyms', 'services-fitness-pt', 'services-fitness-yoga'], sample: [1200000, 12, 4] },
  class: { name: '학원·강의', word: '수강료', unit: '달', count: '몇 달치', roots: ['services-education-certification', 'services-education-test-prep', 'services-education-english', 'services-education-language', 'services-education-online', 'services-education-coding'], sample: [1800000, 6, 2] },
  funeral: { name: '상조', word: '상조 부금', unit: '번', count: '몇 번에', roots: ['services-care-funeral'], sample: [4800000, 120, 30] },
  match: { name: '결혼정보', word: '가입비', unit: '번', count: '만남 몇 번', roots: ['services-events-matchmaking'], sample: [3600000, 6, 2] },
};

// AI 답에 나왔지만 돈을 먼저 내는 곳이 아닐 수 있어 이름 쪽과 고르는 칸에서 뺀 것: 무료이거나 나라가 돕는 과정, 지원 제도, 추모공원, 시설을 찾아 주는 앱.
export const SKIP = new Set(['삼성청년SW아카데미', '우아한테크코스', '네이버 부스트캠프', '프로그래머스 데브코스', '내일배움캠프', '카카오테크 부트캠프', '코드잇 스프린트', '멋쟁이사자처럼 부트캠프', '내일배움카드', 'K-Digital Training', 'EBSi', 'K-MOOC', '경기도 지식 (GSEEK)', '강남인강', '생활코딩', '분당추모공원 휴', '다짐']);
