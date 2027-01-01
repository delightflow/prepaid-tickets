// 장부의 부채 칸과 내 표, 계산 결과, 할 일, 회사 수치를 그리는 HTML 조각 (빌드와 브라우저가 함께 쓴다)
import { big, plan, short, SOURCES, todos, won } from './money.js';
import { TRADES } from './trades.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const weekText = (week) => { const [, m, d] = week.split('-').map(Number); return `${m}월 ${d}일 주 측정`; };
export const dayText = (d) => { const [y, m, n] = d.split('-').map(Number); return `${y}년 ${m}월 ${n}일`; };
export const GENRANK = 'https://www.genrank.com/ko-kr';
export const questionUrl = (slug) => `${GENRANK}/q/${encodeURIComponent(slug)}`;
export const brandUrl = (slug) => `${GENRANK}/e/${encodeURIComponent(slug)}`;
export const categoryUrl = (key) => `${GENRANK}/c/${encodeURIComponent(key)}`;
export const reportUrl = (no) => `https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${no}`;
/** 받침에 맞춰 이/가를 붙인다 */
export const subject = (s) => `${s}${(s.charCodeAt(s.length - 1) - 0xac00) % 28 ? '이' : '가'}`;
export const weekShort = (week) => weekText(week).replace(' 측정', '');
export const out = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;

/** 숫자 옆에 다는 GenRank.com의 그 쪽 링크와 측정 주 */
export const from = (href, week) => `<span class="src">${out(href, `GenRank.com ${weekShort(week)}`)}</span>`;

/** 표 한 묶음. 주홍은 회사 장부의 부채 칸에 남은 내 몫이다. 장수가 많으면 글자를 빼고 작게 그린다. */
export function ticketsHtml(p) {
  const small = p.months > 24, save = p.mode === 'save', unit = TRADES[p.trade].unit;
  return `<div class="strip${small ? ' small' : ''}" role="group" aria-label="${save ? '지금까지 낸 회차' : '지금까지 쓴 표'}">${Array.from({ length: p.months }, (_, i) => {
    const on = i < p.used;
    return `<button type="button" class="t${on === save ? '' : ' off'}" data-used="${i + 1 === p.used ? i : i + 1}" aria-pressed="${on}" aria-label="${i + 1}${save ? '회' : unit}, ${won(p.per)}">${small ? '' : `<b>${i + 1}</b><span>${short(p.per)}</span>`}</button>`;
  }).join('')}</div>`;
}

const whenText = (p) => (p.mode === 'save' ? `${p.used}번 낸 지금` : !p.used ? '결제한 날' : p.trade === 'match' ? `${p.used}번 만난 뒤` : `${p.used}달 쓴 뒤`);
/** 카드 할부여도 회사는 값을 한꺼번에 받으므로, 장부에는 쓰지 않은 몫 전부가 남는다. */
export const inBook = (p) => (p.mode === 'save' ? p.paid : p.left);
export const liveHtml = (p) => `<p class="stay"><span>${whenText(p)}, <span>부채 칸에 남은 내 돈</span></span><b>${won(inBook(p))}</b></p><p class="sales" data-sales><span>${p.mode === 'save' ? '매출로 넘어간 돈 <small>장례를 치른 뒤에 넘어갑니다</small>' : '매출 칸으로 넘어간 돈'}</span><b>${won(p.got)}</b></p>`;

const names = (c) => [...new Set(c.rows.map(([name]) => name.replace(/\(.*\)/, '')))].join('·');
/** 회사가 공시한 부채 줄. 고를 수 있는 단추이기도 하다. */
function lineHtml(b, on) {
  const c = b.c;
  return `<div class="line"><label><input type="radio" name="brand" value="${esc(b.name)}"${on ? ' checked' : ''}><span class="who">${esc(b.label ?? b.name)}</span><span class="acc">${c ? names(c) : b.name ? '공시와 잇지 못함' : '공시 없음'}</span><span class="num">${c ? won(c.now) : ''}</span></label>${c ? out(reportUrl(c.report), `원문<span class="sr"> ${esc(b.name)} 감사보고서</span>`) : ''}</div>`;
}

const BACK_TEXT = {
  gym: (p) => `쓴 몫과 위약금 10%(${short(p.back.fee)})를 뺀 값입니다. 위약금은 이보다 클 수 없습니다. ${out(...SOURCES.fee)}`,
  class: () => `달을 꽉 채워 쓰고 남은 달을 모두 돌려받는 경우입니다. ${out(...SOURCES.class)}`,
  match: (p) => (p.used ? `가입비의 80%에 남은 만남의 비율을 곱한 값입니다. ${out(...SOURCES.settle)}` : `프로필을 받기 전이면 90%입니다. 받은 뒤에는 85%, 만남 날짜가 정해진 뒤에는 80%입니다. ${out(...SOURCES.settle)}`),
  funeral: () => `관리비와 모집수당을 뺀 값이라 처음 몇 회는 거의 없습니다. 50%는 법에 따라 은행이나 공제조합 등을 통해 보전됩니다. ${out(...SOURCES.settle)}`,
};

/** 그만둘 때 실제로 오가는 돈. 할부가 남아 있으면 이미 낸 돈과 남은 할부를 나눠 적는다. */
function backHtml(p) {
  const { amount, fee } = p.back;
  const end = amount > 0 ? `<b>${short(amount)}</b>을 돌려받습니다` : amount < 0 ? `<b>${short(-amount)}</b>을 더 냅니다` : '주고받을 돈이 없습니다';
  if (p.unpaid) return `<p>이때 내가 그만두면 이렇게 정산하는 것이 기준입니다.</p>
<table class="settle"><tbody><tr><th>이미 낸 돈</th><td>${short(p.paid)}</td></tr><tr><th>쓴 몫</th><td>− ${short(p.got)}</td></tr>${fee ? `<tr><th>위약금 10%</th><td>− ${short(fee)}</td></tr>` : ''}<tr class="end"><th>정산하면</th><td>${end}</td></tr><tr><th>남은 할부</th><td>${short(p.unpaid)}, 취소되면 내지 않음</td></tr></tbody></table>
<p>카드 취소로 처리되는 방식은 카드사마다 다를 수 있습니다. 전체를 취소한 뒤 쓴 몫과 위약금을 따로 내기도 합니다. ${out(...(p.trade === 'gym' ? SOURCES.fee : SOURCES.class))}</p>`;
  if (amount < 0) return `<p>이때 그만두면 위약금 10%(${short(fee)})가 남은 몫보다 커서, 기준대로 셈하면 ${end}. ${out(...SOURCES.fee)}</p>`;
  return `<p>${p.mode === 'save' ? '지금 해약하면' : '이때 그만두면'} <b>${short(amount)}</b>을 돌려받는 것이 기준입니다. ${BACK_TEXT[p.trade](p)}</p>`;
}

export function resultHtml(p) {
  if (!p.amount) return '<p class="when">먼저 낼 돈을 넣어 주세요.</p><p>안내받은 금액을 넣으면 그만둘 때의 기준이 나옵니다.</p>';
  return `<p class="when">${whenText(p)}, 냈지만 아직 못 받은 돈</p><p class="sum">${won(p.ahead)}</p>
${p.back ? backHtml(p) : p.unpaid ? `<p>다 썼지만 남은 할부금 <b>${short(p.unpaid)}</b>은 계속 냅니다.</p>` : ''}`;
}

/** 고른 회사의 원문 줄. 좋고 나쁨을 말하지 않는다. */
export function corpHtml(p, pick) {
  const c = pick?.c;
  if (!c) return pick?.name ? `<p>${esc(pick.name)}의 운영사는 공시 자료와 잇지 못했습니다. 계약서의 사업자등록번호로 확인하세요. <a href="#number">번호 확인하기</a></p>` : '';
  return `<p><b>${esc(c.corp)}</b> 재무상태표의 부채, ${c.date}</p><dl>${c.rows.map(([name, v]) => `<div><dt>${esc(name)}</dt><dd>${won(v)}</dd></div>`).join('')}</dl><p>${p.amount ? `내 돈으로 치면 ${Math.floor(c.now / p.amount).toLocaleString('ko-KR')}명이 낸 만큼입니다. ` : ''}회원이 많다는 뜻일 수 있고, 이 숫자로 좋고 나쁨은 알 수 없습니다. ${out(reportUrl(c.report), 'DART 원문 보기')}</p>`;
}

export function askHtml(p, pick) {
  if (!p.amount) return '<h2>먼저 낼 돈을 넣어 주세요</h2><p>안내받은 금액을 넣으면 물어볼 말이 나옵니다.</p>';
  return `<h2>카드를 꺼내기 전에 이 말을 보내세요</h2><pre>${esc(todos(p, pick).at(-1).ask)}</pre><p class="tools"><button type="button" class="btn main" data-copy>복사하기</button><button type="button" class="btn" data-share>이 장부 보내기</button><button type="button" class="btn" data-keep>담아 두기</button><button type="button" class="btn" data-ics>달력에 넣기</button></p><p class="said" role="status"></p>`;
}

export function todosHtml(p, pick) {
  if (!p.amount) return '';
  return `<ol class="todos">${todos(p, pick).slice(0, -1).map((t) => `<li><h3>${esc(t.title)}</h3><p>${esc(t.text)}${t.link ? ` ${out(t.link[0], t.link[1])}` : ''}${t.go ? ` <a href="${t.go}">번호 확인하기</a>` : ''}</p></li>`).join('')}</ol>`;
}

/** 이 업종을 물은 AI 답이 장부의 이 줄을 말했는지, 고른 곳을 AI가 어떻게 말했는지 */
export function sayHtml(trade, t, pick, week) {
  const line = `<p>${TRADES[trade].name} 질문에 AI가 한 답 ${t.answers}개 가운데 선수금이나 선수수익을 말한 답은 <b>${t.book}개</b>입니다. ${from(categoryUrl(TRADES[trade].roots[0]), week)}</p>`;
  if (!pick) return line;
  const q = pick.says;
  return `${line}<p>AI 답 <b>${pick.n}개</b>에 ${esc(pick.name)} 이름이 나왔습니다. 품질이나 판매 순위가 아닙니다. ${from(brandUrl(pick.slug), week)}</p>${q ? `<blockquote>“${esc(q.text)}”</blockquote><p class="from">${esc(q.model)} · ${out(questionUrl(q.question), '이 답이 나온 질문')}</p>` : ''}`;
}

/** data: { week, models, trades: { 업종: { answers, book, list: [브랜드] } } } */
export function boxHtml(input, { data, name = '', trades = true, fixed = null } = {}) {
  const p = plan(input);
  const save = p.mode === 'save', t = TRADES[p.trade], now = data.trades[p.trade];
  const pick = fixed ?? now.list.find((b) => b.name === name);
  const lines = fixed ? [fixed] : [...now.list, { name: '', label: '동네 가게, 여기 없는 곳' }];
  return `<section class="box" data-name="${esc(pick?.name ?? '')}"${fixed ? ' data-fixed' : ''}${trades ? ' data-open' : ''}><div class="desk"><form id="plan" autocomplete="off">
${trades ? `<div class="seg four" role="radiogroup" aria-label="업종">${Object.entries(TRADES).map(([k, x]) => `<label><input type="radio" name="trade" value="${k}"${k === p.trade ? ' checked' : ''}><span>${x.name}</span></label>`).join('')}</div>` : `<input type="hidden" name="trade" value="${p.trade}">`}
<div class="sheet"><p class="head"><b>재무상태표</b><span>부채 <small>받았지만 아직 주지 않은 몫</small></span></p>
<div role="radiogroup" aria-label="돈을 낼 곳">${lines.map((b) => lineHtml(b, b.name === (pick?.name ?? ''))).join('')}</div>
<div class="mine"><div class="money"><label><span>${save ? '내가 모두 낼 돈' : '내가 낼 돈'}</span><span class="field"><input name="amount" inputmode="numeric" value="${p.amount.toLocaleString('ko-KR')}">원</span></label><label><span>${t.count}</span><span class="field"><input name="months" inputmode="numeric" value="${p.months}">${t.unit}</span></label></div>
<p class="how">${save ? '지금까지 낸 만큼 표를 눌러 보세요.' : p.trade === 'match' ? '표를 누르면 만난 만큼 매출로 넘어갑니다.' : '표를 누르면 한 달씩 매출로 넘어갑니다.'}</p>
<div data-tickets>${ticketsHtml(p)}</div></div><div data-live aria-live="polite">${liveHtml(p)}</div></div></form>
<p class="note">검은 줄은 감사보고서의 숫자이고, 주홍 줄은 넣은 금액으로 그린 내 몫입니다.</p></div>
<div class="tell"><div class="ai" data-say aria-live="polite">${sayHtml(p.trade, now, pick, data.week)}</div>
<div class="corp" data-corp aria-live="polite">${corpHtml(p, pick)}</div>
<div data-ask>${askHtml(p, pick)}</div>
<details><summary>중간에 그만두면 얼마를 돌려받나요?</summary>${t.unit === '달' ? `<div class="seg four pay" role="radiogroup" aria-label="내는 방법">${[[1, '한 번에'], [3, '할부 3달'], [6, '6달'], [12, '12달']].map(([k, x]) => `<label><input form="plan" type="radio" name="pay" value="${k}"${k === p.pay ? ' checked' : ''}><span>${x}</span></label>`).join('')}</div>` : ''}<div class="result" data-result aria-live="polite">${resultHtml(p)}</div></details>
<details><summary>계약서에서 확인할 것</summary><div data-todos>${todosHtml(p, pick)}</div></details></div></section>`;
}

/** 회사가 공시한 먼저 받은 돈. 좋고 나쁨을 말하지 않는다. */
export function bookHtml(c) {
  const a = c.ahead;
  return `<table class="book"><caption>${esc(c.corp)}의 공시 수치</caption><tbody>
<tr><th>계정과목</th><td>${a.accounts.map((x) => `${esc(x.name)} ${won(x.now)}`).join('<br>')}</td></tr>
<tr><th>합계</th><td>${won(a.now)}<br><small>한 해 전 ${won(a.before)}</small></td></tr>
<tr><th>기준일</th><td>${dayText(a.date)}</td></tr>
<tr><th>재무제표</th><td>${a.kind}</td></tr>
<tr><th>출처</th><td>${out(reportUrl(a.report), `금융감독원 DART ${esc(a.title)}`)}</td></tr></tbody></table>`;
}
export { big, short, won };
