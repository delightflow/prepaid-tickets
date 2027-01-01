// GenRank AI 답 원문에서 먼저 낸 돈과 관련된 말이 있는지 세고, 권한 이름과 그 문장을 추리는 모듈
export const TOPICS = {
  back: { name: '환불·위약금', re: /환불|위약금|중도\s?해지|해약/ },
  ahead: { name: '선납·할부·월 결제', re: /선납|선결제|할부|일시불|월\s?(?:결제|납|정액)|장기\s?(?:등록|결제|회원권)/ },
  guard: { name: '폐업·보증보험·선수금', re: /폐업|먹튀|부도|보증보험|선수금|공제조합|보전/ },
};

/** 답을 문장으로 나눈다. 출처 목록과 주소, 표시 기호는 뺀다. */
export function sentences(text) {
  const main = text.split(/\n\s*(?:#+\s*)?\**\s*(?:출처|참고\s?(?:자료|링크)?|Sources?|References?)\s*\**\s*:?\s*\n/i)[0];
  return main.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '').split(/\n+/)
    .filter((l) => !/^\s*\|/.test(l))
    .flatMap((l) => l.split(/(?<=[.!?다요죠])\s+(?=[가-힣A-Z0-9“"‘'*])/).filter(Boolean))
    .map((s) => s.replace(/\*\*|__|`/g, '').replace(/^[\s#>*\-•·✅✔️☑️👉📌💡⚠️\d.)]+/u, '').replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

export function summarize(results, { week, trade }) {
  const count = () => ({ answers: 0, any: 0, ...Object.fromEntries(Object.keys(TOPICS).map((k) => [k, 0])) });
  const counts = { all: count() };
  const questions = [], said = [];
  const models = new Set();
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
      const hit = Object.entries(TOPICS).filter(([, t]) => list.some((s) => t.re.test(s))).map(([k]) => k);
      for (const c of [counts.all, counts[key] ??= count()]) { c.answers++; if (hit.length) c.any++; for (const k of hit) c[k]++; }
      for (const s of list) { const topics = Object.keys(TOPICS).filter((k) => TOPICS[k].re.test(s)); if (topics.length && s.length >= 12 && s.length <= 160) said.push({ question: r.question.slug, trade: key, model: model.get(a.model_id) ?? a.model_id, topics, text: s }); }
      for (const e of new Map((a.entities ?? []).filter((e) => e.role === 'answer').map((e) => [e.slug, e])).values()) {
        const b = brands.get(e.slug) ?? { slug: e.slug, name: e.name, n: 0 };
        b.n++;
        // 이름을 대며 한 말 가운데 한 줄로 읽히는 가장 짧은 것
        const s = list.filter((x) => x.includes(e.name) && x.length >= e.name.length + 16 && x.length <= 90).sort((x, y) => x.length - y.length)[0];
        if (s && !(b.says?.text.length <= s.length)) b.says = { text: s, model: model.get(a.model_id) ?? a.model_id, question: r.question.slug };
        brands.set(e.slug, b);
      }
    }
    questions.push({ slug: r.question.slug, text: r.question.text, trade: key, answers, brands: [...brands.values()].sort((a, b) => b.n - a.n).slice(0, 12) });
  }
  return { week, models: models.size, counts, questions, said };
}
