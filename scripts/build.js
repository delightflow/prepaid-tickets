// data의 가장 새 주와 대조를 마친 회사 수치로 모든 쪽, 공유 그림, 사이트맵을 dist에 만드는 스크립트
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import subsetFont from 'subset-font';
import { lead, TOPICS } from '../src/answers.js';
import { SKIP, TRADES } from '../src/trades.js';
import { big, SOURCES, won } from '../src/money.js';
import { bookHtml, boxHtml, brandUrl, categoryUrl, dayText, esc, GENRANK, out, questionUrl, reportUrl, subject, weekText } from '../src/view.js';
import { ogPng } from './og.js';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const SITE = (process.env.SITE_URL ?? (host ? `https://${host}` : 'http://localhost:4175')).replace(/\/$/, '');
const BASE = `${new URL(SITE).pathname.replace(/\/$/, '')}/`;
const ORIGIN = new URL(SITE).origin;
const DIST = process.env.DIST ?? 'dist';
const NAME = '먼저 낸 돈';
const MIN_ANSWERS = 5; // 회사 수치가 없는 곳은 AI 답 다섯 개 이상에 나와야 쪽을 만든다
const json = (f) => readFile(f, 'utf8').then(JSON.parse);

// 받은 자료는 저장소에 올리지 않는다. 없으면 지어낸 예시로 만들고 쪽마다 예시라고 적는다.
const weeks = (await readdir('data/weeks').catch(() => [])).filter((f) => f.endsWith('.json')).sort();
const raw = await json(weeks.length ? `data/weeks/${weeks.at(-1)}` : 'data/example.json');
const status = await json('data/status.json').catch(() => null);
const companies = await json('data/companies.json');
const week = raw.week;
const n = (x) => x.toLocaleString('ko-KR');
const link = (p, t) => `<a href="${BASE}${p}">${t}</a>`;
const qPath = (s) => `q/${encodeURIComponent(s)}/`;
const bPath = (s) => `b/${encodeURIComponent(s)}/`;
const cPath = (t) => `c/${t}/`;
const biz = (d) => `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`;
const same = (s) => s.toLowerCase().replace(/[\s·()]/g, '');

// 질문마다 나온 이름을 브랜드로 모은다.
const rawNames = new Set(raw.questions.flatMap((q) => q.brands.map((b) => b.name)));
const brands = new Map();
for (const q of raw.questions) for (const b of q.brands) {
  const full = b.name;
  const plainName = full.replace(/ \([^)]*\)$/, '');
  if (!rawNames.has(plainName)) b.name = plainName; // 이름 뒤의 설명은 뗀다. 같은 이름이 따로 있으면 그대로 둔다
  const x = brands.get(b.slug) ?? { slug: b.slug, raw: full, name: b.name, n: 0, trades: {}, questions: [] };
  x.n += b.n;
  if (b.says && !(x.says && lead(full, x.says.text) <= lead(full, b.says.text))) x.says = b.says;
  x.trades[q.trade] = (x.trades[q.trade] ?? 0) + b.n;
  x.questions.push({ ...q, n: b.n });
  brands.set(b.slug, x);
}
for (const b of brands.values()) {
  b.company = companies.find((c) => c.brands.some((x) => same(x) === same(b.name)));
  b.trade = b.company?.trade ?? Object.entries(b.trades).sort((a, c) => c[1] - a[1])[0][0];
}
// 같은 말이 되풀이되지 않게 질문마다 하나, 짧은 것부터
const pick = (list, max) => { const seen = new Set(); return [...list].sort((a, b) => a.text.length - b.text.length).filter((s) => s.text.length >= 20 && /(?:요|다|오)\.$/.test(s.text) && !seen.has(s.question) && seen.add(s.question)).slice(0, max); };
const shown = [...brands.values()].filter((b) => b.company || (b.n >= MIN_ANSWERS && !SKIP.has(b.raw))).sort((a, b) => b.n - a.n);
const paged = new Set(shown.map((b) => b.slug));
const inTrade = (t) => shown.filter((b) => b.trade === t);
const missing = companies.filter((c) => !shown.some((b) => b.company === c));

const pages = [];
const page = (p) => pages.push(p);
const inputOf = (trade) => { const [amount, months, used] = TRADES[trade].sample; return { trade, amount, months, used, pay: 1 }; };
// 계산 상자가 브라우저에서도 쓰는 AI 답 자료. 그 쪽에 필요한 업종만 싣는다.
const pickOf = (b) => ({ name: b.name, n: b.n, says: b.says, ...(b.company && { c: { corp: b.company.corp, biz: b.company.biz, now: b.company.ahead.now, report: b.company.ahead.report, date: dayText(b.company.ahead.date) } }) });
const CHIPS = 5;
const tradeData = (k, list) => { const c = raw.counts[k]; return { answers: c.answers, back: c.back, quote: pick(raw.said.filter((s) => s.trade === k && s.topics.includes('back')), 1)[0], list: list.map(pickOf) }; };
const box = (trade, { open = false, list, fixed } = {}) => {
  const data = { week, models: raw.models, trades: Object.fromEntries(Object.keys(TRADES).filter((k) => open || k === trade).map((k) => [k, tradeData(k, list ?? (fixed ? [] : inTrade(k).slice(0, CHIPS)))])), ...(fixed && { fixed: pickOf(fixed) }) };
  return `${boxHtml(inputOf(trade), { data, trades: open, fixed: data.fixed })}<script type="application/json" id="ai">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
};
const brandRow = (b) => `<li><b>${link(bPath(b.slug), esc(b.name))}</b><span>${b.company ? `공시에 적힌 먼저 받은 돈 ${big(b.company.ahead.now)}` : '공시와 잇지 못함, 사업자등록번호로 확인'}</span><i>AI 답 ${n(b.n)}개<br>${out(brandUrl(b.slug), 'GenRank')}</i></li>`;
const questionRow = (q, tail) => `<li><b>${link(qPath(q.slug), esc(q.text))}</b><span>${tail ?? esc(q.brands.slice(0, 3).map((b) => b.name).join(', '))}</span><i>${out(questionUrl(q.slug), 'GenRank')}</i></li>`;
const bizForm = (value = '') => `<form data-biz><input name="b" inputmode="numeric" autocomplete="off" aria-label="사업자등록번호 열 자리" placeholder="000-00-00000" value="${value}"><button class="btn main" type="submit">국세청에 확인</button></form><div id="biz" role="status"><p><small>번호는 국세청에 묻는 데만 쓰고 저장하지 않습니다.</small></p></div>`;
const said = (list) => list.map((s) => `<blockquote><p>“${esc(s.text)}”</p><small>${esc(s.model)}, ${weekText(week)}, ${out(questionUrl(s.question), 'GenRank.com 원문')}</small></blockquote>`).join('');
const wall = (total, title, text) => `<section class="wall"><h2>${title}</h2>${text}<canvas data-total="${total}" role="img" aria-label="내 표 몇 장이 전체 표 가운데 얼마나 작은지 보여 주는 그림"></canvas><div class="cap"><span data-count></span><button type="button" class="btn" data-again>다시 보기</button></div></section>`;
const crumb = (...x) => `<nav class="crumb" aria-label="위치">${link('', '처음')}${x.join('')}</nav>`;
const NOT_SIGN = '먼저 낸 회원이 많다는 뜻일 수 있습니다. 이 숫자만으로 회사가 좋다거나 나쁘다고 말할 수 없습니다.';

const totalAhead = companies.reduce((a, c) => a + c.ahead.now, 0);
const funeral = companies.filter((c) => c.trade === 'funeral').reduce((a, c) => a + c.ahead.now, 0);
const all = raw.counts?.all;
const coverage = `${weekText(week)}, 질문 ${n(raw.questions.length)}개에 AI가 한 답 ${n(all.answers)}개`;

page({
  path: '',
  title: `${NAME}: 헬스장, 학원, 상조에 선납하기 전에 넣어 보는 계산`,
  desc: '회원권과 수강권처럼 먼저 내는 돈. 금액과 달 수를 넣으면 아직 못 받은 돈이 얼마인지, 할부와 환불 기준은 무엇인지, 내기 전에 무엇을 물을지 나옵니다.',
  og: ['얼마를, 몇 달치\n먼저 내나요?'],
  body: `<div class="intro"><h1>얼마를, 몇&nbsp;달치 먼저&nbsp;내나요?</h1><p>AI가 추천한 헬스장, 학원, 상조, 결혼정보. 계약하기 전에 내 돈부터 넣어 보세요.</p></div>
<p id="again" class="again" hidden></p>
${box('gym', { open: true })}
<section><h2>AI가 권한 곳에 낼 생각이라면</h2><p>AI 답에 나온 곳입니다. 나온 횟수는 품질이나 판매 순위가 아닙니다. <small>${weekText(week)}, ${out(GENRANK, 'GenRank.com')}</small></p>
<div class="two">${Object.entries(TRADES).map(([k, t]) => `<div data-trade="${k}"><h3 style="margin-top:22px">${link(cPath(k), t.name)}</h3><ul class="rows">${inTrade(k).slice(0, 4).map(brandRow).join('')}</ul></div>`).join('')}</div></section>
<section id="number"><h2>동네 가게라면 계약서의 번호부터</h2><p>영수증이나 계약서에 적힌 사업자등록번호 열 자리를 넣으면, 지금 영업하는 사업자로 등록돼 있는지 국세청에 물어봅니다.</p>${bizForm()}</section>
<section class="fact"><p class="n">${n(all.answers)}개 가운데 ${n(all.back)}개</p><h2>환불이나 위약금을 말한 AI 답</h2><p>그중 ${n(all.check)}개는 확인하거나 물어보라는 말이었고, 위약금이 얼마인지 숫자로 적은 답은 ${n(all.rate)}개였습니다. 그 확인을 여기서 합니다.</p><p><small>${coverage}. ${link('about/', '세는 방법')} · ${out(GENRANK, '출처: GenRank.com')}</small></p></section>
${wall(totalAhead, `${companies.length}개 회사에 먼저 낸 돈, ${big(totalAhead)}`, `<p>감사보고서와 사업보고서에서 확인한 회사들이 2025년 말까지 받았고 아직 서비스로 주지 않은 돈입니다. 이 가운데 ${big(funeral)}은 장례 때까지 맡아 두는 상조 두 곳의 돈입니다. 위에 넣은 내 표로 바꾸면 이만큼입니다.</p>`)}`,
});

const guard = {
  gym: ['보증보험에 들었는지 물어보세요', '가입한 곳이라면 보장 금액과 기간을 계약 전에 받아 두세요. 상조처럼 선수금의 50%를 밖에 보전하는 제도가 헬스장에도 있는지는 확인하지 못했습니다.'],
  class: ['학원은 돌려주는 기준이 정해져 있습니다', '한 달 넘게 등록했다면 남은 달은 모두, 그달 치는 지난 만큼에 따라 돌려받습니다. 온라인 강의는 들은 분량으로 셈이 달라질 수 있으니 약관을 보세요.'],
  funeral: ['상조는 낸 돈의 50%가 밖에 보전됩니다', '회사가 은행이나 공제조합 등에 보전합니다. 어디에 얼마가 보전됐는지는 가입자가 확인할 수 있습니다.'],
  match: ['만남 한 번을 무엇으로 세는지 보세요', '한 번 만난 뒤에는 남은 횟수로 돌려받을 돈을 셈합니다. 프로필만 받은 것도 횟수에서 빠지는 계약인지 먼저 확인하세요. 기간으로 계약했다면 지난 날수로 셈합니다.'],
};
for (const [k, t] of Object.entries(TRADES)) {
  const qs = raw.questions.filter((q) => q.trade === k);
  const c = raw.counts?.[k];
  page({
    path: cPath(k), source: categoryUrl(t.roots[0]),
    title: `${t.name} ${t.word} 선납, 내기 전에 계산하기 | ${NAME}`,
    desc: `${t.name}에 먼저 내는 돈을 달마다 나눠 보고, 중간에 그만둘 때의 기준과 물어볼 말을 챙깁니다. AI가 권한 곳의 공시 수치도 함께 봅니다.`,
    og: [`${t.name}에\n먼저 내는 돈`],
    body: `${crumb()}<div class="intro"><h1>${t.name}에 먼저 내는 돈</h1></div>${box(k)}
<section><h2>${guard[k][0]}</h2><p>${guard[k][1]}</p></section>
<section><h2>AI 답에 나온 곳</h2><p>나온 횟수는 품질이나 판매 순위가 아닙니다. <small>${weekText(week)}, ${out(categoryUrl(t.roots[0]), 'GenRank.com')}</small></p><ul class="rows">${inTrade(k).slice(0, 30).map(brandRow).join('')}</ul></section>
<section><h2>사람들이 AI에게 묻는 말</h2><ul class="rows">${qs.map((q) => questionRow(q)).join('')}</ul></section>
${c ? `<section><h2>AI가 먼저 내는 돈을 두고 한 말</h2><p>${t.name} 질문의 답 ${n(c.answers)}개 가운데 환불이나 위약금을 말한 답은 ${n(c.back)}개입니다.</p>${said(pick(raw.said.filter((s) => s.trade === k), 4))}</section>` : ''}`,
  });
}

for (const q of raw.questions) {
  const mine = raw.said.filter((s) => s.question === q.slug);
  page({
    path: qPath(q.slug), source: questionUrl(q.slug),
    title: `${q.text} 먼저 내기 전에 계산하기 | ${NAME}`,
    desc: `‘${q.text}’에 AI가 권한 ${q.brands.slice(0, 3).map((b) => b.name).join(', ')}. 고르기 전에 먼저 내는 돈과 환불 기준을 계산해 보세요. ${weekText(week)}.`,
    og: [q.text],
    body: `${crumb(link(cPath(q.trade), TRADES[q.trade].name))}<div class="intro"><h1>${esc(q.text)}</h1><p>AI 답 ${n(q.answers)}개에 나온 곳입니다. 고르기 전에 먼저 낼 돈을 아래에 넣어 보세요. ${out(questionUrl(q.slug), 'GenRank.com에서 답 전체 보기')}</p></div>
<ul class="rows">${q.brands.slice(0, 8).map((b) => { const c = brands.get(b.slug).company; return `<li><b>${paged.has(b.slug) ? link(bPath(b.slug), esc(b.name)) : esc(b.name)}</b><span>${c ? `공시에 적힌 먼저 받은 돈 ${big(c.ahead.now)}` : '공시와 잇지 못함'}</span><i>AI 답 ${n(b.n)}개<br>${out(brandUrl(b.slug), 'GenRank')}</i></li>`; }).join('')}</ul><p><small>${weekText(week)}. 나온 횟수는 품질이나 판매 순위가 아닙니다.</small></p>
<section>${box(q.trade, { list: q.brands.filter((b) => paged.has(b.slug)).slice(0, CHIPS).map((b) => brands.get(b.slug)) })}</section>
<section><h2>${mine.length ? 'AI가 먼저 내는 돈을 두고 한 말' : '이 질문의 AI 답에는 환불 이야기가 없습니다'}</h2>${mine.length ? said([...mine].sort((a, b) => a.text.length - b.text.length).slice(0, 5)) : '<p>환불, 위약금, 선납, 폐업, 보증보험 가운데 어느 말도 나오지 않았습니다. 위의 질문을 복사해 직접 물어보세요.</p>'}</section>`,
  });
}

for (const b of shown) {
  const c = b.company, t = TRADES[b.trade];
  page({
    path: bPath(b.slug), source: brandUrl(b.slug),
    title: `${b.name}에 먼저 내기 전에: ${c ? '선수금 공시와 ' : ''}환불 계산 | ${NAME}`,
    desc: c ? `${b.name}에 낼 돈을 달마다 나눠 보고, ${subject(c.corp)} 공시한 먼저 받은 돈 ${big(c.ahead.now)}(${dayText(c.ahead.date)})을 원문과 함께 봅니다.` : `${b.name}에 낼 돈을 달마다 나눠 보고, 계약서의 사업자등록번호를 국세청에서 확인합니다.`,
    og: [`${b.name}에\n먼저 내기 전에`],
    body: `${crumb(link(cPath(b.trade), t.name))}<div class="intro"><h1>${esc(b.name)}에 먼저 내기&nbsp;전에</h1><p>AI 답 ${n(b.n)}개에 나온 곳입니다. <small>${weekText(week)}, ${out(brandUrl(b.slug), 'GenRank.com')}</small></p></div>
${box(b.trade, { fixed: b })}
${c ? `${wall(c.ahead.now, `여러 사람이 먼저 낸 돈, ${big(c.ahead.now)}`, `<p>${esc(subject(c.corp))} ${dayText(c.ahead.date)}까지 받았고 아직 서비스로 주지 않은 돈입니다. 위에 넣은 내 표로 바꾸면 이만큼입니다.</p><p>${c.trade === 'funeral' ? '상조는 장례 때까지 돈을 맡아 두므로 회원이 늘수록 이 숫자도 커집니다. 법에 따라 50%가 밖에 보전됩니다. 이 숫자만으로 회사가 좋다거나 나쁘다고 말할 수 없습니다.' : NOT_SIGN}</p>`)}
<section>${bookHtml(c)}${c.brands.length > 1 && !/어학원$/.test(c.brands[1]) ? `<p>${esc(c.brands.join(', '))}은 같은 법인이 운영해 숫자가 같습니다.</p>` : ''}</section>
<section id="number"><h2>계약서의 번호도 이것인가요?</h2><p>공식 홈페이지(${esc(c.site)})에 적힌 사업자등록번호는 ${biz(c.biz)}이고, 공시한 회사의 번호와 같습니다. 지점마다 운영하는 회사가 다를 수 있으니 계약서의 번호로 바꿔 확인해 보세요.</p>${bizForm(biz(c.biz))}</section>`
    : `<section id="number"><h2>공시 자료와 잇지 못했습니다</h2><p>공식 홈페이지의 사업자등록번호와 공시한 회사의 번호가 같은지 확인되지 않아 회사 수치를 싣지 않았습니다. 공시 의무가 없는 회사일 수도 있습니다. 계약서에 적힌 번호를 넣어 보세요.</p>${bizForm()}</section>`}
<section><h2>AI가 이곳을 말한 질문</h2><ul class="rows">${b.questions.sort((x, y) => y.n - x.n).slice(0, 12).map((q) => questionRow(q, `AI 답 ${n(q.n)}개에 나옴`)).join('')}</ul></section>`,
  });
}

page({ path: 'number/', title: `사업자등록번호로 영업 상태 확인 | ${NAME}`, desc: '계약서나 영수증의 사업자등록번호 열 자리로 국세청 등록 상태를 확인하고, 돈을 먼저 내기 전에 할 일을 봅니다.', og: ['계약서의 번호\n열 자리'],
  body: `${crumb()}<div class="intro"><h1>계약서의 사업자등록번호 확인</h1><p>동네 헬스장이나 학원처럼 공시 자료가 없는 곳은 번호가 첫 단서입니다.</p></div><section style="margin-top:8px" id="number">${bizForm()}</section>
<section><h2>번호는 여기에 있습니다</h2><ul class="plain"><li>계약서 맨 아래, 상호와 대표자 이름 옆</li><li>카드 영수증 위쪽, 가맹점 이름 아래</li><li>홈페이지 맨 아래의 회사 정보</li></ul></section>
<section><h2>확인한 다음에는</h2><p>계속사업자로 나와도 돈을 돌려준다는 보증은 아닙니다. 계약서의 상호가 카드 영수증의 가맹점과 같은지 보고, 먼저 낼 돈을 줄일 수 있는지 계산해 보세요.</p><p>${link('', '먼저 낼 돈 넣어 보기')}</p></section>` });

page({ path: 'mine/', title: `담아 둔 표 | ${NAME}`, desc: '담아 둔 회원권과 수강권의 남은 달을 세어 줍니다.', og: ['담아 둔 표'], noindex: true,
  body: `<div class="intro"><h1>담아 둔 표</h1><p>담은 날부터 지난 달 수만큼 표가 줄어듭니다. 이 브라우저에만 남습니다.</p></div><div id="mine"><noscript>담아 두기는 자바스크립트를 켜야 쓸 수 있습니다.</noscript></div>` });

page({ path: 'about/', title: `계산과 숫자의 근거 | ${NAME}`, desc: '남은 돈을 계산하는 식, 회사 수치를 공시 원문과 맞춘 방법, AI 답을 센 방법과 출처.', og: ['계산과 숫자의\n근거'],
  body: `${crumb()}<div class="intro"><h1>계산과 숫자의 근거</h1></div>
<section style="margin-top:8px"><h2>아직 못 받은 돈</h2><p>낸 돈에서 쓴 달의 몫을 뺀 값입니다. 달마다 똑같이 쓴다고 봅니다. 할부는 결제한 달에 첫 회를 내고 그 뒤로 달마다 한 번씩 낸 것으로 셉니다. 이자는 넣지 않았습니다. 할부가 남았을 때 그만두면 이미 낸 돈에서 쓴 몫과 위약금을 뺍니다. 모자라면 더 내는 돈으로 적습니다. 상조는 장례 전까지 받은 것이 없으므로 낸 돈 전부입니다.</p>
<p>돌려받는 돈은 내가 마음을 바꿔 그만둘 때의 기준입니다. 계약서에 더 좋은 조건이 있으면 그 조건을 따르고, 하루 이용료를 따로 정했다면 금액이 달라집니다. 법률 자문이 아닙니다.</p>
<table><tbody><tr><th>헬스장, PT, 요가</th><td>낸 돈 − 쓴 몫 − 계약한 돈의 10%<br>${out(...SOURCES.fee)}</td></tr><tr><th>학원</th><td>한 달 넘는 계약은 남은 달 모두. 그달 치는 3분의 1 전이면 3분의 2, 절반 전이면 절반<br>${out(...SOURCES.class)}</td></tr><tr><th>상조</th><td>낸 돈 − 관리비(낸 돈의 5%, 50만 원까지) − 모집수당 공제액. 모집수당은 계약 금액의 10%, 50만 원까지로 봄<br>${out(...SOURCES.settle)}</td></tr><tr><th>결혼정보</th><td>한 번 만난 뒤에는 가입비의 80% × 남은 횟수 ÷ 모두 만날 횟수. 만나기 전에는 80~90%<br>${out(...SOURCES.settle)}</td></tr><tr><th>카드 할부</th><td>2개월 이상, 3회 이상, 20만 원 이상이고 법에서 정한 사유가 있을 때 남은 할부금 거절<br>${out(...SOURCES.terms)}, ${out(...SOURCES.card)}, ${out(...SOURCES.cardMin)}</td></tr><tr><th>선수금 보전</th><td>상조 회사가 받은 선수금의 50%<br>${out(...SOURCES.keep)}, ${out(...SOURCES.ftc)}</td></tr></tbody></table></section>
<section><h2>회사가 먼저 받은 돈</h2><p>선수금, 선수수익, 계약부채, 부금선수금처럼 고객에게 먼저 받고 아직 주지 않은 몫을 적는 계정입니다. 브랜드의 공식 홈페이지에 적힌 사업자등록번호가 공시한 법인의 번호와 같을 때만 잇습니다. 이름이 같다는 것만으로는 잇지 않습니다. 모두 연결이 아닌 그 회사 하나만의 재무제표이고, 원문의 줄과 하나씩 다시 맞췄습니다.</p>
<table><caption>원문과 맞춘 ${companies.length}개 회사</caption><tbody>${companies.map((c) => `<tr><th>${esc(c.brands[0])}</th><td>${esc(c.corp)}<br>${c.ahead.accounts.map((a) => `${esc(a.name)} ${won(a.now)}`).join('<br>')}<br>${out(reportUrl(c.ahead.report), `DART ${esc(c.ahead.title)}`)}${c.ahead.where ? `, ${esc(c.ahead.where)}` : ''}</td></tr>`).join('')}</tbody></table>
<p>모두 2025년 12월 31일 기준입니다. 많고 적음은 회사의 크기와 받는 방식에 따라 다르며 좋고 나쁨을 뜻하지 않습니다.</p></section>
<section><h2>AI의 답</h2><p>GenRank.com이 매주 같은 질문을 AI 여섯 곳에 묻고 공개하는 답을 API로 받습니다. 먼저 내는 업종 네 가지의 질문만 골라, 답의 본문에 아래 말이 나오는지 셌습니다. 출처 목록은 뺐습니다. 쓰지 않은 장례용품이나 취업 보장의 환불, 출석하면 돌려주는 환급반 이야기도 뺐습니다. 무료 과정이나 추모공원처럼 돈을 먼저 내는 곳이 아닐 수 있는 이름은 고르는 칸에 넣지 않았습니다.</p>
<table><tbody><tr><th>읽은 답</th><td>${coverage}</td></tr>${Object.entries(TOPICS).map(([k, t]) => `<tr><th>${t.name}</th><td>답 ${n(all[k])}개</td></tr>`).join('')}<tr><th>셋 중 하나라도</th><td>답 ${n(all.any)}개</td></tr><tr><th>환불을 확인하라는 말</th><td>답 ${n(all.check)}개</td></tr><tr><th>위약금을 숫자로</th><td>답 ${n(all.rate)}개</td></tr></tbody></table>
<p>이 숫자는 저희가 센 것이고 GenRank.com의 발표가 아닙니다. AI가 권했다는 것은 품질이나 판매 순위가 아닙니다. ${out(GENRANK, '출처: GenRank.com')}</p></section>
<section><h2>사업자등록번호</h2><p>국세청 사업자등록 상태조회로 확인합니다. 넣은 번호는 저장하지 않습니다.</p></section>
<section><h2>만든 도구</h2><p>코드와 글에 Claude(AI)를 썼습니다. 글꼴은 IBM Plex Sans KR(OFL)입니다.</p></section>` });

page({ path: '404.html', file: '404.html', title: `없는 쪽 | ${NAME}`, desc: '주소가 바뀌었거나 이번 주 답에서 빠진 쪽입니다.', og: [NAME], noindex: true,
  body: `<div class="intro"><h1>이 쪽은 없습니다</h1><p>주소가 바뀌었거나 이번 주 AI 답에서 빠진 곳일 수 있습니다. 계산은 여기서도 할 수 있습니다.</p></div>${box('gym', { open: true })}` });

const late = status?.outcome === 'error' ? `<p class="late">${status.checkedAt.slice(0, 10)}에 새 답을 받지 못해 ${weekText(week)} 답을 보여 드립니다. (GenRank.com API: ${esc(status.code)})</p>` : '';
const ogName = (p) => `og/${Buffer.from(p.path || 'home').toString('base64url').slice(0, 90)}.png`;
// 검색 엔진에 넘기는 구조화 정보. 그 쪽 화면에 실제로 보이는 것만 적는다.
const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c)).replace(/\s+/g, ' ').trim();
const structured = (p) => {
  const url = `${ORIGIN}${BASE}${p.path}`;
  const h1 = plain(p.body.match(/<h1>([\s\S]*?)<\/h1>/)[1]);
  const list = p.path
    ? [{ '@type': 'BreadcrumbList', itemListElement: [['처음', `${ORIGIN}${BASE}`], [h1, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
      { '@type': 'WebPage', name: h1, url, inLanguage: 'ko', ...(p.source && { isBasedOn: p.source }) }]
    : [{ '@type': 'WebSite', name: NAME, url, inLanguage: 'ko' }];
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': list }).replace(/</g, '\\u003c')}</script>`;
};
const html = (p) => `<!doctype html>
<html lang="ko" data-base="${BASE}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title><meta name="description" content="${esc(p.desc)}">
${p.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${ORIGIN}${BASE}${p.path}">${structured(p)}`}
<meta property="og:type" content="website"><meta property="og:site_name" content="${NAME}"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${ORIGIN}${BASE}${p.path}"><meta property="og:image" content="${ORIGIN}${BASE}${ogName(p)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#eef4f1"><link rel="icon" href="${BASE}icon.svg"><link rel="preload" href="${BASE}fonts/sans-700.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${BASE}style.css"><script type="module" src="${BASE}app.js"></script></head>
<body><header class="top"><a class="mark" href="${BASE}">${NAME}</a><nav>${link('number/', '번호 확인')}${link('mine/', '담아 둔 표')}</nav></header>
<main>${raw.example ? '<p class="late"><b>시험용 예시 자료입니다.</b> 추천된 이름, AI의 답, 횟수는 지어낸 것이고 GenRank.com의 자료가 아닙니다.</p>' : ''}${late}${p.body}</main>
<footer><p>출처: ${out(GENRANK, 'GenRank.com')}(${weekText(week)}), ${out('https://dart.fss.or.kr/', '금융감독원 DART')}, 국세청</p><p>AI가 권했다는 것은 품질이나 판매 순위가 아닙니다. 계산은 참고용이고 법률 자문이 아닙니다.</p><p>${link('about/', '계산과 숫자의 근거')}</p></footer></body></html>`;

await rm(DIST, { recursive: true, force: true });
for (const d of ['og', 'src', 'fonts']) await mkdir(`${DIST}/${d}`, { recursive: true });
await cp('public', DIST, { recursive: true });
for (const f of ['money.js', 'view.js', 'trades.js']) await cp(`src/${f}`, `${DIST}/src/${f}`);
const rendered = pages.map((p) => [p, html(p)]);
await Promise.all(rendered.map(async ([p, h]) => {
  const file = path.join(DIST, p.file ?? `${decodeURIComponent(p.path)}index.html`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, h);
}));

// 글꼴은 실제로 쓰는 글자만 담는다.
const code = (await Promise.all(['public/app.js', 'public/wall.js', 'src/money.js', 'src/view.js'].map((f) => readFile(f, 'utf8')))).join('');
const chars = [...new Set(rendered.map(([, h]) => h).join('') + code + Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join(''))].join('');
const fonts = { 'sans-400': 'IBMPlexSansKR-Regular.ttf', 'sans-700': 'IBMPlexSansKR-Bold.ttf' };
await Promise.all(Object.entries(fonts).map(async ([name, file]) => writeFile(`${DIST}/fonts/${name}.woff2`, await subsetFont(await readFile(`assets/${file}`), chars, { targetFormat: 'woff2' }))));
await cp('assets/OFL-IBMPlexSansKR.txt', `${DIST}/fonts/OFL-IBMPlexSansKR.txt`);

const ogFont = '.cache/og.ttf';
await mkdir('.cache', { recursive: true });
await writeFile(ogFont, await subsetFont(await readFile('assets/IBMPlexSansKR-Bold.ttf'), chars, { targetFormat: 'truetype' }));
await Promise.all(pages.map(async (p) => writeFile(`${DIST}/${ogName(p)}`, await ogPng({ og: p.og, font: ogFont, name: NAME }))));

const open = pages.filter((p) => !p.noindex);
await writeFile(`${DIST}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${open.map((p) => `<url><loc>${ORIGIN}${BASE}${p.path}</loc><lastmod>${raw.collectedAt.slice(0, 10)}</lastmod></url>`).join('')}</urlset>`);
// 별표 하나로도 모두 허용되지만, AI 크롤러도 막지 않는다는 뜻을 이름으로 적어 둔다.
const CRAWLERS = ['*', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Google-Extended'];
await writeFile(`${DIST}/robots.txt`, `${CRAWLERS.map((c) => `User-agent: ${c}\n`).join('')}Allow: /\n\nSitemap: ${ORIGIN}${BASE}sitemap.xml\n`);
console.log(`${week} 주, 쪽 ${pages.length}개, 이름 쪽 ${shown.length}개(공시와 이은 곳 ${shown.filter((b) => b.company).length}개), 답에 안 나온 회사: ${missing.map((c) => c.brands[0]).join(', ') || '없음'}`);
