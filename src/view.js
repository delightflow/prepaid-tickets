// 회수권, 계산 결과, 할 일, 회사 수치를 그리는 HTML 조각 (빌드와 브라우저가 함께 쓴다)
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
export const out = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;

/** 표 한 묶음. 주홍은 아직 못 받은 몫이다. 장수가 많으면 글자를 빼고 작게 그린다. */
export function ticketsHtml(p) {
  const small = p.months > 24, save = p.mode === 'save', unit = TRADES[p.trade].unit;
  return `<div class="strip${small ? ' small' : ''}" role="group" aria-label="${save ? '지금까지 낸 회차' : '지금까지 쓴 표'}">${Array.from({ length: p.months }, (_, i) => {
    const on = i < p.used;
    return `<button type="button" class="t${on === save ? '' : ' off'}" data-used="${i + 1 === p.used ? i : i + 1}" aria-pressed="${on}" aria-label="${i + 1}${save ? '회' : unit}, ${won(p.per)}">${small ? '' : `<b>${i + 1}</b><span>${short(p.per)}</span>`}</button>`;
  }).join('')}</div>`;
}

const whenText = (p) => (p.mode === 'save' ? `${p.used}번 낸 지금` : !p.used ? '결제한 날' : p.trade === 'match' ? `${p.used}번 만난 뒤` : `${p.used}달 쓴 뒤`);
export const liveHtml = (p) => `<span>${whenText(p)}, <span>아직 못 받은 돈</span></span><b>${won(p.ahead)}</b>`;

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

export function resultHtml(p, pick) {
  if (!p.amount) return '<p class="when">먼저 낼 돈을 넣어 주세요.</p><p>안내받은 금액을 넣으면 아직 못 받은 돈과 할 일이 나옵니다.</p>';
  const c = pick?.c;
  return `<p class="when">${whenText(p)}, 냈지만 아직 못 받은 돈</p><p class="sum">${won(p.ahead)}</p>
${p.back ? backHtml(p) : p.unpaid ? `<p>다 썼지만 남은 할부금 <b>${short(p.unpaid)}</b>은 계속 냅니다.</p>` : ''}
${c ? `<p class="corp"><b>${esc(pick.name)}</b>의 운영사 ${esc(c.corp)}에는 여러 사람이 먼저 낸 돈이 <b>${big(c.now)}</b> 있습니다. 내 표로 바꾸면 ${Math.floor(c.now / Math.max(1, p.per)).toLocaleString('ko-KR')}장입니다. 회원이 많다는 뜻일 수 있고, 이 숫자로 좋고 나쁨은 알 수 없습니다. ${out(reportUrl(c.report), `DART 원문, ${c.date} 기준`)}</p>` : ''}`;
}

export function todosHtml(p, pick) {
  if (!p.amount) return '';
  return `<h2>${p.mode === 'save' ? '넣기 전에 할 일' : '내기 전에 할 일'}</h2><ol class="todos">${todos(p, pick).map((t) => `<li><h3>${esc(t.title)}</h3>${t.text ? `<p>${esc(t.text)}${t.link ? ` ${out(t.link[0], t.link[1])}` : ''}${t.go ? ` <a href="${t.go}">번호 확인하기</a>` : ''}</p>` : ''}${t.ask ? `<pre>${esc(t.ask)}</pre><p class="tools"><button type="button" class="btn main" data-copy>복사하기</button><button type="button" class="btn" data-keep>담아 두기</button><button type="button" class="btn" data-ics>달력에 넣기</button></p><p class="said" role="status"></p>` : ''}</li>`).join('')}</ol>`;
}

/** 고른 업종이나 브랜드에 대해 AI가 실제로 한 말 */
export function sayHtml(t, pick, week) {
  const q = pick ? pick.says : t.quote;
  const from = `${weekText(week)} · ${out(q ? questionUrl(q.question) : GENRANK, '출처: GenRank.com')}`;
  const lead = pick ? `AI 답 ${t.answers}개 가운데 <b>${pick.n}개</b>에 나온 곳입니다. 품질이나 판매 순위가 아닙니다.` : `AI 답 ${t.answers}개 가운데 환불이나 위약금을 말한 답은 <b>${t.back}개</b>입니다.`;
  return `<p>${lead}</p>${q ? `<blockquote>“${esc(q.text)}”</blockquote>` : ''}<p class="from">${q ? `${esc(q.model)} · ` : ''}${from}</p>`;
}

/** view: { week, models, trades: { 업종: { answers, back, quote, list: [브랜드] } } } */
export function boxHtml(input, { data, name = '', trades = true, fixed = null } = {}) {
  const p = plan(input);
  const save = p.mode === 'save', t = TRADES[p.trade], now = data.trades[p.trade];
  const pick = fixed ?? now.list.find((b) => b.name === name);
  return `<section class="box" data-name="${esc(pick?.name ?? '')}"${fixed ? ' data-fixed' : ''}${trades ? ' data-open' : ''}><div class="desk"><form data-plan autocomplete="off">
${trades ? `<div class="seg four" role="radiogroup" aria-label="업종">${Object.entries(TRADES).map(([k, x]) => `<label><input type="radio" name="trade" value="${k}"${k === p.trade ? ' checked' : ''}><span>${x.name}</span></label>`).join('')}</div>` : `<input type="hidden" name="trade" value="${p.trade}">`}
<div class="ai">${fixed ? '' : `<h2>AI ${data.models}곳이 추천한 곳</h2><div class="seg" role="radiogroup" aria-label="AI가 추천한 곳">${[...now.list, { name: '', label: '다른 곳' }].map((b) => `<label><input type="radio" name="brand" value="${esc(b.name)}"${b.name === (pick?.name ?? '') ? ' checked' : ''}><span>${esc(b.label ?? b.name)}</span></label>`).join('')}</div>`}<div data-say aria-live="polite">${sayHtml(now, pick, data.week)}</div></div>
<div class="money"><label><span>${save ? '모두 낼 돈' : '먼저 내는 돈'}</span><span class="field"><input name="amount" inputmode="numeric" value="${p.amount.toLocaleString('ko-KR')}">원</span></label><label><span>${t.count}</span><span class="field"><input name="months" inputmode="numeric" value="${p.months}">${t.unit}</span></label></div>
${t.unit === '달' ? `<div class="pay"><div class="seg four" role="radiogroup" aria-label="내는 방법">${[[1, '한 번에'], [3, '할부 3달'], [6, '6달'], [12, '12달']].map(([k, x]) => `<label><input type="radio" name="pay" value="${k}"${k === p.pay ? ' checked' : ''}><span>${x}</span></label>`).join('')}</div></div>` : ''}</form>
<p class="how">${save ? '지금까지 낸 만큼 표를 눌러 보세요.' : p.trade === 'match' ? '만난 횟수만큼 표를 뜯어 보세요.' : '쓴 달만큼 표를 뜯어 보세요.'}</p>
<div data-tickets>${ticketsHtml(p)}</div><p class="live" data-live>${liveHtml(p)}</p></div>
<div class="tell"><div class="result" data-result aria-live="polite">${resultHtml(p, pick)}</div>
<div data-todos>${todosHtml(p, pick)}</div></div></section>`;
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
