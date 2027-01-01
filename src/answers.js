// GenRank AI 답 원문에서 먼저 낸 돈과 관련된 말이 있는지 세고, 권한 이름과 그 문장을 추리는 모듈
export const TOPICS = {
  // 쓰지 않은 장례용품, 취업 보장, 체험 수업의 환불은 먼저 낸 돈 이야기가 아니라서 뺀다.
  // '환급'만 나온 말은 거의 출석하면 돌려주는 환급반 광고라 세지 않는다.
  back: { name: '환불·위약금', re: /환불|위약금|중도\s?해지|해약/, not: /미사용 품목|환불 보장|체험 레슨을 환불/ },
  ahead: { name: '선납·할부·월 결제', re: /선납|선결제|할부|일시불|월\s?(?:결제|납|정액)|장기\s?(?:등록|결제|회원권)/ },
  guard: { name: '폐업·보증보험·선수금', re: /폐업|먹튀|(?<!여)부도(?!덕)|보증보험|선수금|공제조합|보전/ },
};

/** 답을 문장으로 나눈다. 출처 목록과 주소, 표시 기호는 뺀다. */
export function sentences(text) {
  const main = text.split(/\n\s*(?:#+\s*)?\**\s*(?:출처|참고\s?(?:자료|링크)?|Sources?|References?)\s*\**\s*:?\s*\n/i)[0];
  return main.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '').split(/\n+/)
    .filter((l) => !/^\s*\|/.test(l))
    .map((l) => l.replace(/\s*\[\d+(?:,\s*\d+)*\]/g, ''))
    .flatMap((l) => l.split(/(?<=[.!?다요죠])\s+(?=[가-힣A-Z0-9“"‘'*])/).filter(Boolean))
    .map((s) => s.replace(/\*\*|__|`/g, '').replace(/^[\s#>*\-•·✅✔️☑️👉📌💡⚠️]+/u, '').replace(/^\d{1,2}[.)]\s*/, '').replace(/\s*\[\d+(?:,\s*\d+)*\]/g, '').replace(/\s*\([a-z0-9.-]+\.[a-z]{2,}(?:\/[^)]*)?\)/gi, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

const hits = (t, s) => t.re.test(s) && !t.not?.test(s);
const CHECK = /확인|물어|비교|따져|점검|체크|살펴|고려/; // 사람에게 확인을 맡기는 말
/** 먼저 낸 돈을 가리키는 낱말. 화면에도 이 낱말을 그대로 적는다. */
export const WORDS = ['선수금', '선수수익', '계약부채', '부채', '예수금', '예치금', '선납', '선불', '선결제', '먼저 낸 돈', '미리 낸 돈', '먼저 받은 돈', '미리 받은 돈'];
const BOOK = /선\s?수금|선수\s?수익|부채|예수금|예치|선납|선불|선결제|(?:먼저|미리)\s?(?:낸|내는|받은|받는)\s?(?:돈|금액)/;
/** 낱말 없이 먼저 낸다고 풀어 쓴 말 */
const LOOSELY = /(?:먼저|미리)\s?(?:내고|내야|내는|낸|결제|납부|지불)/;
const RATE = /위약금\s?\d+\s?%|\d+\s?%의?\s?위약금/; // 얼마를 빼는지 숫자로 말한 답

// 곳마다 싣는 말은 값, 계약, 지점, 여는 시간처럼 고르는 데 쓸 것만. 평가와 순위, 나쁜 말은 싣지 않는다.
const COST = /\d(?:만|천)?\s?원|수강료|이용료|이용권|회원권|가입비|약정|할부|납입/;
const PLACE = /지점|직영|24시간|\d+\s?호점/;
const LOOSE = /언급|거론|추천|꼽|순위|\d위|최고|최대|가장|후보|커뮤니티|후기|블로그|비싸|비싼|저렴|불만|단점|아쉽|주의|논란|다만|비교|비해/;
/** 작을수록 먼저 싣는다. 쓸 말이 아니면 Infinity */
export const lead = (name, s) => (LOOSE.test(s) || !s.startsWith(name) ? Infinity : COST.test(s) ? s.length : PLACE.test(s) ? 1000 + s.length : Infinity);

export function summarize(results, { week, trade }) {
  const count = () => ({ answers: 0, any: 0, check: 0, rate: 0, book: 0, loosely: 0, ...Object.fromEntries(Object.keys(TOPICS).map((k) => [k, 0])) });
  const counts = { all: count() };
  const questions = [], said = [];
  const models = new Set();
  // 어느 회사를 두고 한 환불·폐업 이야기는 세기만 하고 문장으로 옮기지 않는다.
  const names = [...new Set(results.flatMap((r) => r.responses ?? []).flatMap((a) => a.entities ?? []).map((e) => e.name))];
  for (const r of results) {
    const key = trade.get(r.question.slug);
    const model = new Map((r.models ?? []).map((m) => [m.model_id, m.name]));
    const brands = new Map();
    let answers = 0;
    for (const a of r.responses ?? []) {
      if (!a.response_text) continue;
      answers++;
      models.add(a.model_id);
      const list = sentences(a.response_text);
      const hit = Object.entries(TOPICS).filter(([, t]) => list.some((s) => hits(t, s))).map(([k]) => k);
      for (const c of [counts.all, counts[key] ??= count()]) { c.answers++; if (hit.length) c.any++; for (const k of hit) c[k]++; if (list.some((s) => hits(TOPICS.back, s) && CHECK.test(s))) c.check++; if (list.some((s) => RATE.test(s))) c.rate++; if (list.some((s) => BOOK.test(s))) c.book++; else if (list.some((s) => LOOSELY.test(s))) c.loosely++; }
      for (const s of list) { const topics = Object.keys(TOPICS).filter((k) => hits(TOPICS[k], s)); if (topics.length && s.length >= 12 && s.length <= 120 && !/[\[\]|]/.test(s) && !names.some((x) => s.includes(x))) said.push({ question: r.question.slug, trade: key, model: model.get(a.model_id) ?? a.model_id, topics, text: s }); }
      for (const e of new Map((a.entities ?? []).filter((e) => e.role === 'answer').map((e) => [e.slug, e])).values()) {
        const b = brands.get(e.slug) ?? { slug: e.slug, name: e.name, n: 0 };
        b.n++;
        const s = list.filter((x) => x.includes(e.name) && x.length >= e.name.length + 16 && x.length <= 90 && !/[\[\]|]/.test(x) && /(?:요|다)\.$/.test(x) && lead(e.name, x) < Infinity && !Object.values(TOPICS).some((t) => t !== TOPICS.ahead && hits(t, x)) && !names.some((o) => !e.name.includes(o) && !o.includes(e.name) && x.includes(o))).sort((x, y) => lead(e.name, x) - lead(e.name, y))[0];
        if (s && !(b.says && lead(e.name, b.says.text) <= lead(e.name, s))) b.says = { text: s, model: model.get(a.model_id) ?? a.model_id, question: r.question.slug };
        brands.set(e.slug, b);
      }
    }
    questions.push({ slug: r.question.slug, text: r.question.text, trade: key, answers, brands: [...brands.values()].sort((a, b) => b.n - a.n).slice(0, 12) });
  }
  return { week, models: models.size, counts, questions, said };
}
