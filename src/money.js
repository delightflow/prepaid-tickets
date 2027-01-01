// 먼저 낸 돈이 달마다 어떻게 줄어드는지, 그만두면 얼마를 돌려받는지 계산하는 모듈 (서버와 브라우저가 함께 쓴다)

/** mode: spend 한 번에 내고 나눠 쓴다, save 나눠 내며 모은다 */
export const RULES = { gym: 'spend', class: 'spend', funeral: 'save', match: 'spend' };
export const CARD_MIN = 200000; // 할부거래법 제16조 제2항, 시행령 제11조: 신용카드 할부는 20만 원 이상
export const CARD_TIMES = 3; // 할부거래법 제2조: 2개월 이상에 걸쳐 3회 이상

const round = Math.round;
export const clean = ({ amount, months, used = 0, pay = 1, trade = 'gym' }) => {
  const m = Math.min(240, Math.max(1, Math.trunc(months) || 1));
  const t = RULES[trade] ? trade : 'gym';
  // 상조는 나눠 내는 계약이고, 결혼정보는 표가 달이 아니라 만남 횟수라 할부와 맞물리지 않는다.
  return { trade: t, amount: Math.min(1e10, Math.max(0, round(amount) || 0)), months: m, used: Math.min(m, Math.max(0, Math.trunc(used) || 0)), pay: ['gym', 'class'].includes(t) && [3, 6, 12].includes(Number(pay)) ? Number(pay) : 1 };
};

/** 값을 모두 냈다고 볼 때 그만두면 돌려받는 기준액. 음수면 더 낼 돈이다. 근거는 context-notes.md의 법령 대조표에 있다. */
const BACK = {
  // 계속거래 고시 별표: 헬스·피트니스업, 요가·필라테스업의 위약금은 총계약대금의 10%
  gym: (v, left) => ({ amount: left - v.amount / 10, fee: v.amount / 10 }),
  // 학원법 시행령 별표 4: 시작 전 전액, 1개월 초과 계약은 남은 달 전액 (달을 꽉 채워 쓴 경우)
  class: (v, left) => ({ amount: left, fee: 0 }),
  // 소비자분쟁해결기준: 프로필 제공 전 90%, 한 번 만난 뒤 80% × 잔여횟수/총횟수
  match: (v) => (v.used ? { amount: v.amount * 0.8 * (v.months - v.used) / v.months, fee: 0 } : { amount: v.amount * 0.9, fee: v.amount / 10 }),
  // 소비자분쟁해결기준 정기형 상조: 납입금 − 관리비(5%, 50만 원까지) − 모집수당 공제액
  funeral: (v, left, per) => {
    const paid = per * v.used, hire = Math.min(500000, v.amount / 10);
    return { amount: Math.max(0, paid - Math.min(500000, paid * 0.05) - hire * (0.75 + 0.25 * v.used / v.months)), fee: 0 };
  },
};

/** used만큼 쓴(상조는 낸) 때의 돈 */
export function plan(input) {
  const v = clean(input);
  const mode = RULES[v.trade];
  const per = v.amount / v.months;
  const got = mode === 'spend' ? per * v.used : 0; // 이미 받은 몫
  // 할부 첫 회는 결제한 달, 그다음은 달마다 한 번 낸 것으로 본다.
  const paid = mode === 'save' ? per * v.used : v.amount * Math.min(v.pay, v.used + 1) / v.pay;
  const ahead = Math.max(0, paid - got); // 냈지만 아직 받지 못한 몫
  const unpaid = mode === 'save' ? 0 : v.amount - paid;
  const left = v.amount - got;
  const none = mode === 'save' ? !v.used : v.used >= v.months;
  const b = none ? null : BACK[v.trade](v, left, per);
  return {
    ...v, mode, per: round(per), got: round(got), paid: round(paid), ahead: round(ahead), unpaid: round(unpaid), left: round(left), // 할부가 남아 있으면 아직 안 낸 돈을 뺀 것이 실제로 오가는 돈이다 (이미 낸 돈 − 쓴 몫 − 위약금)
    back: b && { amount: round(b.amount - unpaid), fee: round(b.fee) }, card: v.pay >= CARD_TIMES && v.amount >= CARD_MIN,
  };
}

/** 사업자등록번호 열 자리의 마지막 검산 */
export function bizNumber(text) {
  const d = String(text).replace(/\D/g, '');
  if (d.length !== 10) return null;
  const s = [1, 3, 7, 1, 3, 7, 1, 3, 5].reduce((a, w, i) => a + w * d[i], 0) + Math.floor((5 * d[8]) / 10);
  return (10 - (s % 10)) % 10 === Number(d[9]) ? d : null;
}

export const won = (n) => `${round(n).toLocaleString('ko-KR')}원`;
/** 254억 원, 2조 9,119억 원처럼 읽는 말로 */
export function big(n) {
  const e = round(n / 1e8);
  if (e >= 10000) return `${Math.floor(e / 10000).toLocaleString('ko-KR')}조${e % 10000 ? ` ${(e % 10000).toLocaleString('ko-KR')}억` : ''} 원`;
  if (n >= 1e8) return `${e.toLocaleString('ko-KR')}억 원`;
  return n >= 1e4 ? `${Math.floor(n / 1e4).toLocaleString('ko-KR')}만 원` : won(n);
}
/** 120만 원, 68만 5,000원 */
export function short(n) {
  const r = round(n), m = Math.floor(r / 1e4), rest = r % 1e4;
  if (r >= 1e8) return big(r);
  return m ? (rest ? `${m.toLocaleString('ko-KR')}만 ${rest.toLocaleString('ko-KR')}원` : `${m.toLocaleString('ko-KR')}만 원`) : won(r);
}

const LAW = (p) => `https://www.law.go.kr/${p.split('/').map(encodeURIComponent).join('/')}`;
export const SOURCES = {
  card: [LAW('법령/할부거래에관한법률/제16조'), '할부거래법 제16조'],
  cardMin: [LAW('법령/할부거래에관한법률시행령/제11조'), '할부거래법 시행령 제11조'],
  terms: [LAW('법령/할부거래에관한법률/제2조'), '할부거래법 제2조'],
  keep: [LAW('법령/할부거래에관한법률/제27조'), '할부거래법 제27조'],
  fee: [LAW('행정규칙/계속거래등의해지·해제에따른위약금및대금의환급에관한산정기준'), '공정위 계속거래 고시 별표'],
  settle: [LAW('행정규칙/소비자분쟁해결기준'), '소비자분쟁해결기준'],
  gym: ['https://www.easylaw.go.kr/CSA/template/hwp/csm/1453/4-1-2-6/parsed/content.view.html', '법제처 생활법령'],
  class: ['https://www.easylaw.go.kr/CSA/template/hwp/csm/631/3-1-3-16/parsed/content.view.html', '법제처 생활법령'],
  funeral: ['https://www.easylaw.go.kr/CSA/template/hwp/csm/1811/1-2-2-2/parsed/content.view.html', '법제처 생활법령'],
  ftc: ['https://www.ftc.go.kr/www/contents.do?key=702', '공정거래위원회 안내'],
};
const dash = (b) => `${b.slice(0, 3)}-${b.slice(3, 5)}-${b.slice(5)}`;

/** 계산 결과와 고른 곳에 맞는 할 일. 원문을 확인한 법과 기준만 쓴다. */
export function todos(p, pick) {
  const out = [];
  const name = pick?.name;
  if (pick?.c) out.push({ id: 'same', title: `계약서의 번호가 ${dash(pick.c.biz)}인지 보세요`, text: `${name}의 공식 홈페이지에 적힌 사업자등록번호입니다. 지점마다 운영하는 회사가 다를 수 있습니다. 번호가 다르면 그 번호로 영업 상태를 확인하세요.`, go: '#number' });
  else if (name) out.push({ id: 'number', title: '계약서에 적힐 사업자등록번호를 먼저 받으세요', text: `${name}의 운영사를 공시 자료에서 확인하지 못했습니다. 번호를 받으면 지금 영업하는 사업자인지 확인할 수 있습니다.`, go: '#number' });
  if (p.mode === 'save') {
    out.push({ id: 'keep', title: '맡겨 둔 선수금을 확인하세요', text: '상조 회사는 받은 선수금의 50%를 은행이나 공제조합 등에 보전해야 합니다. 내 납입 내역이 빠지지 않았는지 보전기관에 물어보세요.', link: SOURCES.ftc });
    out.push({ id: 'cancel', title: '계약서를 받은 날부터 14일 안이면 철회할 수 있습니다', text: '철회한다는 뜻을 서면으로 보냅니다. 받은 날을 적어 두세요.', link: SOURCES.funeral });
  } else if (p.amount < CARD_MIN) {
    out.push({ id: 'small', title: '20만 원보다 적으면 할부로 내도 지급을 거절할 수 없습니다', text: '신용카드 할부의 지급 거절권은 20만 원부터입니다.', link: SOURCES.cardMin });
  } else if (p.card) {
    out.push({ id: 'refuse', title: '업체가 약속을 지키지 않으면 남은 할부금을 거절할 수 있습니다', text: `문을 닫거나 제때 해 주지 않는 것 같은 법에서 정한 사유가 있을 때, 카드사에 먼저 알리고 남은 할부금을 내지 않을 수 있습니다.${p.unpaid ? ` 지금 표시한 때라면 남은 할부금은 ${short(p.unpaid)}입니다.` : ' 지금 표시한 때라면 할부금을 다 낸 뒤라 거절할 돈이 없습니다.'} 내가 마음을 바꿔 그만둘 때는 쓴 몫과 위약금을 정산해야 합니다.`, link: SOURCES.card });
  } else {
    const at = Math.max(1, Math.min(p.used || Math.ceil(p.months / 3), p.months - 1));
    const k = p.trade === 'match' ? null : plan({ ...p, pay: 6, used: at });
    out.push({ id: 'split', title: '카드로 3회 이상 나눠 내 보세요', text: `${k ? `6개월 할부면 ${at}달 쓴 뒤에 아직 내지 않은 돈이 ${short(k.unpaid)}입니다. ` : ''}약속한 것을 못 받게 되는 등 법에서 정한 사유가 있으면 아직 내지 않은 할부금은 카드사에 알리고 거절할 수 있습니다. 할부 이자가 붙는지도 보세요.`, link: SOURCES.card });
  }
  if (p.trade === 'gym') out.push({ id: 'gym', title: '위약금이 10%를 넘는지 계약서에서 찾으세요', text: '헬스장, PT, 요가, 필라테스의 위약금은 계약한 돈의 10%까지입니다. 문을 닫거나 한 달 이상 쉬려면 14일 전까지 회원에게 알려야 합니다.', link: SOURCES.fee });
  if (p.trade === 'class') out.push({ id: 'class', title: '그만두는 달의 계산만 따로 보세요', text: '한 달 넘게 등록했다면 남은 달은 모두 돌려받습니다. 그달 치는 수업의 3분의 1이 지나기 전이면 3분의 2, 절반이 지나기 전이면 절반입니다. 녹화 강의는 들은 만큼을 뺍니다.', link: SOURCES.class });
  if (p.trade === 'match') out.push({ id: 'match', title: '무엇을 만남 한 번으로 세는지 적어 달라고 하세요', text: '돌려받는 돈은 남은 횟수로 셈합니다. 프로필만 받은 것도 횟수에서 빠지는지 계약 전에 확인하세요.', link: SOURCES.settle });
  if (['gym', 'class'].includes(p.trade) && p.months >= 6) out.push({ id: 'part', title: `석 달씩 끊으면 먼저 내는 돈이 ${short(p.per * 3)}입니다`, text: '길게 끊어 깎아 주는 값과 견줘 보세요.' });
  out.push({ id: 'ask', title: '내기 전에 이렇게 물어보세요', ask: askText(p, name) });
  return out;
}

export function askText(p, name) {
  const what = p.mode === 'save' ? `한 번에 ${won(p.per)}씩 ${p.months}번` : p.trade === 'match' ? `만남 ${p.months}번에 ${won(p.amount)}` : `${p.months}개월에 ${won(p.amount)}`;
  const lines = [`안녕하세요. ${name ? `${name} ` : ''}결제 전에 여쭙니다. ${what} 내는 조건으로 안내받았습니다.`];
  if (p.mode === 'save') lines.push('1. 제 선수금은 어느 기관에 얼마가 보전되나요?', '2. 중간에 해약하면 회차별로 얼마를 돌려받나요?');
  else lines.push('1. 중간에 그만두면 얼마를 빼고 며칠 안에 돌려주시나요?', p.trade === 'match' ? '2. 프로필만 받은 것도 만남 횟수에서 빠지나요?' : `2. 제가 먼저 내는 ${won(p.amount)}은 다 쓸 때까지 선수금이나 선수수익으로 남는 돈으로 압니다. 문을 닫을 때 이 돈을 돌려받을 보증보험이 있나요?`);
  lines.push(p.mode === 'save' ? '3. 계약서에 적힐 상호와 사업자등록번호를 알려 주세요.' : '3. 카드 할부가 되나요? 현금가와 다르면 차이도 알려 주세요.');
  if (p.mode !== 'save') lines.push('4. 계약서에 적힐 상호와 사업자등록번호를 알려 주세요.');
  return lines.join('\n');
}
