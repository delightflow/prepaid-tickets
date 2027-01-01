// 장부에 내 돈 적기, 표 뜯기, 찾기, 계산 다시 하기, 사업자번호 확인, 복사, 담아 두기, 달력 넣기를 맡는 화면 코드
import { bizNumber, clean, plan, short, todos, won } from './src/money.js';
import { askHtml, boxHtml, cardText, corpHtml, esc, inBook, liveHtml, resultHtml, sayHtml, ticketsHtml, todosHtml, weekShort } from './src/view.js';
import { FRESH, NONE } from './src/states.js';
import { TRADES } from './src/trades.js';

const base = document.documentElement.dataset.base;
const $ = (s, el = document) => el.querySelector(s);
const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const data = JSON.parse($('#ai')?.textContent ?? 'null');
let box = $('.box');
let paid = false; // 카드를 긁었는지
let now = box && { ...read(), used: box.querySelectorAll('.t[aria-pressed=true]').length };

function read() {
  const f = new FormData($('#plan', box));
  const num = (k) => Number(String(f.get(k)).replace(/[^\d]/g, ''));
  return { trade: f.get('trade'), amount: num('amount'), months: num('months'), pay: Number(f.get('pay')) || 1 };
}
const pick = () => data.fixed ?? data.trades[now.trade].list.find((b) => b.name === box.dataset.name);
function draw() {
  const p = plan(now);
  $('[data-tickets]', box).innerHTML = ticketsHtml(p);
  $('[data-card]', box).textContent = cardText(p);
  swipe(paid ? 100 : 0);
  $('[data-say]', box).innerHTML = sayHtml(now.trade, data.trades[now.trade], pick(), data.week);
  $('[data-corp]', box).innerHTML = corpHtml(p, pick());
  $('[data-ask]', box).innerHTML = askHtml(p, pick());
  $('[data-result]', box).innerHTML = resultHtml(p);
  $('[data-todos]', box).innerHTML = todosHtml(p, pick());
  store.set('plan', { ...now, name: box.dataset.name, paid });
  document.dispatchEvent(new CustomEvent('plan', { detail: p }));
}
/** 카드를 민 자리(0~100). 미는 만큼 부채 칸이 차오르고, 끝까지 밀면 표가 찍혀 나온다. */
function swipe(x) {
  const el = $('[data-swipe]', box);
  el.value = x;
  el.parentElement.style.setProperty('--x', x / 100);
  $('[data-live]', box).innerHTML = liveHtml(plan(x < 100 ? { ...now, used: now.trade === 'funeral' ? now.used : 0 } : now), x / 100);
  box.classList.toggle('paid', x >= 100);
  box.classList.add('ready');
}
function settle(to) {
  const el = $('[data-swipe]', box), from = Number(el.value), t0 = performance.now(), ms = still ? 0 : 3 * Math.abs(to - from) + 60;
  const mine = box, step = (t) => {
    if (mine !== box) return;
    const k = ms ? Math.min(1, Math.max(0, (t - t0) / ms)) : 1;
    swipe(Math.round(from + (to - from) * k));
    if (k < 1) return requestAnimationFrame(step);
    if (paid === (to === 100)) return;
    paid = to === 100;
    draw();
    if (paid) { navigator.vibrate?.(35); print(); }
  };
  step(t0);
}
/** 카드를 긁은 자리에서 표가 한 장씩 찍혀 내려온다 */
function print() {
  if (still) return;
  box.querySelectorAll('.t:not(.off)').forEach((el, i) => el.animate([{ transform: 'translateY(-150px) scaleY(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: i * 45, easing: 'cubic-bezier(.2,.9,.3,1.15)', fill: 'backwards' }));
  $('.stay', box).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
}
/** 업종이 바뀌면 칸의 이름과 단위가 모두 바뀌므로 통째로 다시 그린다. */
function redraw(name = '') {
  box.insertAdjacentHTML('afterend', boxHtml(now, { data, name, trades: 'open' in box.dataset, fixed: data.fixed }));
  const old = box;
  box = old.nextElementSibling;
  old.remove();
  draw();
}
/** 뜯긴 표가 매출 줄로 넘어가는 모습 */
function move(from, to) {
  if (still || now.trade === 'funeral' || now.months > 24) return;
  const goal = $('[data-sales]', box).getBoundingClientRect();
  [...box.querySelectorAll('.t')].slice(from, to).forEach((el, i) => {
    const r = el.getBoundingClientRect(), c = el.cloneNode(true);
    c.classList.remove('off');
    c.inert = true;
    Object.assign(c.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: 0, zIndex: 9, pointerEvents: 'none' });
    document.body.append(c);
    c.animate([{ transform: 'none' }, { transform: `translate(${goal.right - r.right - 20}px,${goal.top - r.top - r.height / 4}px) scale(.45)`, opacity: 0.2 }], { duration: 420, delay: i * 40, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'both' }).onfinish = () => c.remove();
  });
}
/** 보내 준 장부 주소에 적힌 값. 샵 뒤는 서버로 가지 않는다. */
function sent() {
  const q = new URLSearchParams(location.hash.slice(1));
  return TRADES[q.get('t')] ? { trade: q.get('t'), amount: Number(q.get('a')), months: Number(q.get('m')), used: Number(q.get('u')), name: q.get('n') ?? '' } : null;
}
if (box) {
  const old = sent() ?? store.get('plan');
  if (old && ('open' in box.dataset || old.trade === now.trade)) { now = clean(old); paid = old.paid ?? true; redraw(old.name); } else draw();
  document.addEventListener('submit', (e) => { if (e.target.id === 'plan') { e.preventDefault(); document.activeElement.blur(); } });
  // 손을 떼면 반 넘게 민 카드는 끝까지 가고, 덜 민 카드는 돌아온다. 카드를 톡 누르기만 해도 긁힌다.
  let far = 0;
  document.addEventListener('change', (e) => { if ('swipe' in e.target.dataset) { settle(!paid && (far < 20 || far >= 50) ? 100 : paid && far > 50 ? 100 : 0); far = 0; } });
  document.addEventListener('pointerup', (e) => { if (e.target.matches?.('[data-swipe]') && !paid && !far) settle(100); });
  document.addEventListener('input', (e) => {
    if ('swipe' in e.target.dataset) { far = Number(e.target.value); box.classList.add('held'); swipe(far); return; }
    if (e.target.form?.id !== 'plan') return;
    const { name, value } = e.target;
    if (name === 'trade') {
      const [amount, months, used] = TRADES[value].sample;
      now = { trade: value, amount, months, used, pay: 1 };
      redraw();
      $(`[name=trade][value=${value}]`, box).focus({ preventScroll: true });
      return;
    }
    if (name === 'brand') box.dataset.name = value;
    now = clean({ ...now, ...read() });
    if (name === 'amount') e.target.value = read().amount ? read().amount.toLocaleString('ko-KR') : '';
    draw();
  });
  // 비우거나 너무 큰 값을 넣고 떠나면 실제로 계산에 쓴 값을 보여 준다.
  document.addEventListener('change', (e) => { if (e.target.name === 'months') e.target.value = now.months; if (e.target.name === 'amount') e.target.value = now.amount.toLocaleString('ko-KR'); });
}

const icsDate = (d) => d.toISOString().slice(0, 10).replace(/-/g, '');
function calendar(p, name) {
  const at = (m) => { const d = new Date(); d.setMonth(d.getMonth() + m); return d; };
  const days = p.trade === 'match' ? [[3, '남은 만남 횟수 세어 보기']] : p.mode === 'save' ? [[12, '상조 납입 내역과 보전기관 확인하기']] : [[Math.max(1, Math.round((p.months - p.used) / 2)), '남은 표 세어 보기'], [Math.max(1, p.months - p.used - 1), '한 달 남음. 다시 낼지 정하기']];
  const esc2 = (s) => s.replace(/[,;]/g, '\\$&');
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//prepaid tickets//KO', ...days.flatMap(([m, t], i) => ['BEGIN:VEVENT', `UID:${Date.now()}-${i}@prepaid-tickets`, `DTSTAMP:${icsDate(new Date())}T000000Z`, `DTSTART;VALUE=DATE:${icsDate(at(m))}`, `SUMMARY:${esc2(`${name || TRADES[p.trade].name} ${t}`)}`, `DESCRIPTION:${esc2(`${location.origin}${base}mine/`)}`, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
  a.download = '먼저-낸-돈.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.used != null && box) { const from = now.used; now = { ...now, used: Number(b.dataset.used) }; draw(); move(from, now.used); box.querySelectorAll('.t')[Math.max(0, now.used - 1)]?.focus({ preventScroll: true }); return; }
  const said = b.closest('[data-ask]')?.querySelector('.said');
  const name = box?.dataset.name ?? '';
  if ('copy' in b.dataset) {
    const text = todos(plan(now), pick()).at(-1).ask;
    try { await navigator.clipboard.writeText(text); said.textContent = '복사했습니다. 상담 창에 붙여 넣으세요.'; } catch { said.textContent = '복사가 막혀 있습니다. 위 글을 길게 눌러 복사하세요.'; }
  }
  if ('share' in b.dataset) {
    const url = `${location.href.split('#')[0]}#${new URLSearchParams({ t: now.trade, a: now.amount, m: now.months, u: now.used, ...(name && { n: name }) })}`;
    const text = `내가 낼 ${short(plan(now).amount)}, 회사 장부에는 ‘부채’로 적힙니다.`;
    if (navigator.share) await navigator.share({ title: document.title, text, url }).catch(() => {});
    else try { await navigator.clipboard.writeText(`${text} ${url}`); said.textContent = '주소를 복사했습니다. 함께 등록할 사람에게 보내세요.'; } catch { said.textContent = '복사가 막혀 있습니다. 주소창의 주소를 보내세요.'; }
  }
  if ('more' in b.dataset) { b.closest('.find').classList.add('all'); b.remove(); }
  if ('ics' in b.dataset) { calendar(plan(now), name); said.textContent = '달력 파일을 받았습니다. 열면 일정이 들어갑니다.'; }
  if ('keep' in b.dataset) {
    const list = (store.get('kept') ?? []).filter((x) => !(x.name === name && x.trade === now.trade));
    said.innerHTML = store.set('kept', [{ ...now, name, path: location.pathname, at: new Date().toISOString().slice(0, 10) }, ...list].slice(0, 30)) ? `담았습니다. 달이 지나면 남은 표를 세어 드립니다. <a href="${base}mine/">담아 둔 것 보기</a>` : '이 브라우저에서는 담아 둘 수 없습니다.';
  }
  if (b.dataset.drop != null) { const l = store.get('kept') ?? []; l.splice(Number(b.dataset.drop), 1); store.set('kept', l); mine(); }
});

// 담아 둔 것: 담은 날부터 지난 달 수만큼 표를 뜯어 보여 준다.
const passed = (at) => { const a = new Date(at), b = new Date(); return Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() - (b.getDate() < a.getDate() ? 1 : 0)); };
const today = (x) => plan({ ...x, used: x.trade === 'match' ? x.used : Math.min(x.months, x.used + passed(x.at)) }); // 만남 횟수는 날짜로 셀 수 없다
function mine() {
  const el = $('#mine');
  if (!el) return;
  const l = store.get('kept') ?? [];
  el.innerHTML = l.length ? l.map((x, i) => { const p = today(x); return `<article><h2>${esc(x.name || TRADES[x.trade].name)}</h2>${ticketsHtml(p).replace(/<button type="button"/g, '<span').replace(/<\/button>/g, '</span>').replace(/ aria-pressed="\w+"| data-used="\d+"/g, '')}<p>${p.mode === 'save' ? `${p.used}번 냈고` : `${p.months - p.used}장 남았고`}, 부채 칸에 남은 내 돈은 <b>${won(inBook(p))}</b>입니다.${p.got > plan(x).got ? ` 담은 뒤로 ${won(p.got - plan(x).got)}이 매출로 넘어갔습니다.` : ''}</p><p class="tools"><a class="btn" href="${esc(x.path)}">다시 열기</a><button type="button" class="btn" data-drop="${i}">지우기</button></p></article>`; }).join('') : `<p>아직 담아 둔 것이 없습니다.</p><p><a class="btn main" href="${base}">돈 넣어 보기</a></p>`;
}
mine();
const kept = store.get('kept');
if (kept?.length && $('#again')) { const s = kept.reduce((a, x) => a + inBook(today(x)), 0); $('#again').innerHTML = `<a href="${base}mine/">담아 둔 표 ${kept.length}묶음, 오늘 부채 칸에 남은 내 돈 ${short(s)}</a>`; $('#again').hidden = false; }

// 찾기: 처음 HTML에 있는 줄만 거른다.
$('.find input')?.addEventListener('input', (e) => {
  const el = e.target.closest('.find'), q = e.target.value.trim(), key = (t) => t.toLowerCase().replace(/\s/g, '');
  let hit = 0;
  el.classList.toggle('on', Boolean(q));
  for (const li of el.querySelectorAll('li')) { const ok = key(li.querySelector('b').textContent).includes(key(q)); li.classList.toggle('hit', ok); hit += ok; }
  const none = $('.none', el);
  none.hidden = !q || hit > 0;
  none.innerHTML = none.hidden ? '' : `${esc(NONE(q))} <a href="${base}number/">번호 확인하기</a>`;
});

// 새 측정 주가 나왔는지 묻는다. 늦거나 막히면 저장해 둔 주를 보여 준다고 적는다.
const fresh = $('.fresh');
if (fresh) {
  const mine = fresh.dataset.week, text = fresh.querySelector('span');
  const say = (t) => { text.textContent = t; };
  const slow = setTimeout(() => say(FRESH.slow), 3000);
  fetch(`${base}api/week`, { signal: AbortSignal.timeout(12000) }).then((r) => r.json())
    .then((d) => say(!d.week ? FRESH.error(d.code ?? 'UNKNOWN') : d.week > mine ? FRESH.newer(weekShort(d.week)) : FRESH.latest(weekShort(mine))))
    .catch((e) => say(FRESH.error(e.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK'))).finally(() => clearTimeout(slow));
}

// 사업자등록번호 확인. 번호는 국세청에 묻는 데만 쓰고 남기지 않는다.
const STATE = {
  '01': (d) => ['계속사업자로 등록돼 있습니다.', `국세청 기준입니다(${d.tax}). 등록이 살아 있다는 뜻이고, 돈을 돌려준다는 보증은 아닙니다. 상호가 계약서와 같은지 보고 내세요.`],
  '02': () => ['휴업자로 등록돼 있습니다.', '국세청 기준입니다. 언제 다시 여는지, 휴업 중에 누가 계약하는지 물어보고 나서 내세요.'],
  '03': (d) => ['폐업자로 등록돼 있습니다.', `국세청 기준입니다${d.end ? `(폐업일 ${d.end.replace(/(\d{4})(\d\d)(\d\d)/, '$1.$2.$3')})` : ''}. 번호를 잘못 적었을 수도 있습니다. 지금 쓰는 사업자등록번호를 다시 받아 확인한 뒤에 내세요.`],
  none: () => ['국세청에 등록되지 않은 번호입니다.', '잘못 옮겨 적었을 수 있습니다. 계약서의 번호를 다시 보세요.'],
};
$('form[data-biz]')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const el = $('#biz');
  const say = (t, p = '') => { el.innerHTML = `<p class="big">${t}</p>${p ? `<p>${p}</p>` : ''}`; };
  const b = bizNumber(e.target.b.value);
  if (!b) return say('번호를 다시 봐 주세요.', '사업자등록번호는 숫자 열 자리이고, 마지막 자리가 앞자리와 맞아야 합니다.');
  say('국세청에 물어보는 중입니다.');
  const slow = setTimeout(() => say('국세청의 답이 늦습니다. 조금만 더 기다려 주세요.'), 3000);
  try {
    const r = await fetch(`${base}api/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ b }), signal: AbortSignal.timeout(12000) });
    const d = await r.json();
    if (r.status === 429) say('잠시 뒤에 다시 눌러 주세요.', '짧은 시간에 여러 번 물었습니다.');
    else if (!r.ok) throw new Error(d.code);
    else say(...STATE[d.state](d));
  } catch { say('지금은 국세청에 물어볼 수 없습니다.', '<a href="https://hometax.go.kr/" target="_blank" rel="noopener">홈택스</a>의 사업자상태 조회에서 같은 번호를 넣어 보세요.'); } finally { clearTimeout(slow); }
});
if ($('canvas[data-total]')) import('./wall.js').then((m) => m.start($('canvas[data-total]'), plan(now)));
