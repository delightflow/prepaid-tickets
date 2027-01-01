// 내 표 한 장에서 시작해, 여러 사람이 먼저 낸 돈을 같은 표로 늘어놓은 벽까지 물러나며 그리는 화면
import { short } from './src/money.js';

const TINTS = ['#ffffff', '#f4f9f7', '#e7f1ed', '#d5e6df', '#c0d8cf'];
const MINE = '#ff6a3d', INK = '#112b3c', DESK = '#0f5a4c';
const hash = (x, y) => { let h = Math.imul(x + 7, 374761393) ^ Math.imul(y + 13, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) % TINTS.length; };
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2);
const font = (s) => `700 ${s}px P, "IBM Plex Sans KR", sans-serif`;

export function start(canvas, first) {
  const total = Number(canvas.dataset.total);
  const note = canvas.parentElement.querySelector('[data-count]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const g = canvas.getContext('2d');
  let p = first, frame = 0, shown = 1;
  // 표 하나가 점 하나인 작은 그림. 표가 아주 작아지면 이것을 깔아 그린다.
  const dots = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const d = dots.getContext('2d');
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { d.fillStyle = TINTS[hash(x, y)]; d.fillRect(x, y, 1, 1); }

  const ticket = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
    if (w < 26) return;
    g.fillStyle = DESK;
    const r = Math.min(5, w * 0.05), step = r * 3.2, n = Math.floor(h / step);
    for (let i = 0; i < n; i++) for (const at of [x, x + w]) { g.beginPath(); g.arc(at, y + (h - (n - 1) * step) / 2 + i * step, r, 0, 7); g.fill(); }
  };
  const label = (x, y, w, h, top) => {
    g.fillStyle = INK; g.textAlign = 'left';
    g.font = font(w * 0.24); g.fillText(top, x + w * 0.13, y + w * 0.36);
    g.font = font(w * 0.16); g.fillText(short(p.per), x + w * 0.13, y + h - w * 0.15);
  };

  const draw = (k) => {
    shown = k;
    const box = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    const W = box.width, H = box.height;
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = DESK;
    g.fillRect(0, 0, W, H);
    const n = Math.max(1, Math.floor(total / Math.max(1, p.per)));
    const cols = Math.max(1, Math.ceil(Math.sqrt((n * W) / H / 1.5)));
    const rows = Math.ceil(n / cols);
    const big = H * 0.6, cell = big * (W / cols / big) ** k, h = cell * 1.5; // 배율을 고르게 줄인다
    const mx = Math.floor(cols / 2), my = Math.floor(rows / 2); // 내 첫 표의 자리
    const ox = W / 2 - (mx + 0.5) * cell, oy = H / 2 - (my + 0.5) * h;
    const x0 = Math.max(0, Math.floor(-ox / cell)), x1 = Math.min(cols, Math.ceil((W - ox) / cell));
    const y0 = Math.max(0, Math.floor(-oy / h)), y1 = Math.min(rows, Math.ceil((H - oy) / h));
    const mine = Math.min(p.months, 12);
    const at = (i) => [mx + (i % 4), my + Math.floor(i / 4)];
    const isMine = (x, y) => x >= mx && x < mx + 4 && y >= my && (y - my) * 4 + x - mx < mine;
    if (cell >= 3) {
      const gap = Math.min(6, cell * 0.1);
      for (let c = 0; c < TINTS.length; c++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        if (hash(x, y) === c && y * cols + x < n && !isMine(x, y)) ticket(ox + x * cell + gap / 2, oy + y * h + gap / 2, cell - gap, h - gap, TINTS[c]);
      }
      for (let i = 0; i < mine; i++) { const [x, y] = at(i), a = ox + x * cell + gap / 2, b = oy + y * h + gap / 2; ticket(a, b, cell - gap, h - gap, MINE); if (cell > 44) label(a, b, cell - gap, h - gap, String(i + 1)); }
    } else {
      let f = 1;
      while (f * cell < 1.5) f *= 2;
      const paper = g.createPattern(dots, 'repeat');
      paper.setTransform(new DOMMatrix([f * cell, 0, 0, f * h, ox, oy]));
      g.imageSmoothingEnabled = false;
      g.fillStyle = paper;
      g.fillRect(Math.max(0, ox), Math.max(0, oy), Math.min(W, ox + cols * cell) - Math.max(0, ox), Math.min(H, oy + rows * h) - Math.max(0, oy));
      g.fillStyle = MINE;
      for (let i = 0; i < mine; i++) { const [x, y] = at(i); g.fillRect(ox + x * cell, oy + y * h, cell, h); }
    }
    // 내 표가 작아지면 돋보기처럼 옆에 크게 꺼내 보여 준다.
    const see = Math.min(1, Math.max(0, (16 - cell) / 10));
    if (see) {
      const w = Math.min(104, W * 0.24), t = w * 1.5, x = W / 2 + w * 0.7, y = H / 2 - t * 1.05, r = Math.max(7, cell * 3);
      g.globalAlpha = see;
      g.strokeStyle = INK; g.lineWidth = 3;
      g.beginPath(); g.moveTo(W / 2 + r * 0.7, H / 2 - r * 0.7); g.lineTo(x + w * 0.3, y + t * 0.9); g.stroke();
      if (cell < 3) { g.fillStyle = MINE; g.beginPath(); g.arc(W / 2, H / 2, 4, 0, 7); g.fill(); }
      g.beginPath(); g.arc(W / 2, H / 2, r + 3, 0, 7); g.stroke();
      g.fillStyle = INK; g.fillRect(x - 6, y - 6, w + 12, t + 12);
      ticket(x, y, w, t, MINE); label(x, y, w, t, '내 표');
      g.globalAlpha = 1;
    }
    const seen = k >= 1 ? n : Math.min(n, Math.max(1, Math.round((Math.min(W, cols * cell) / cell) * (Math.min(H, rows * h) / h))));
    note.textContent = `${seen.toLocaleString('ko-KR')}장`;
  };
  const play = () => {
    cancelAnimationFrame(frame);
    if (still) return draw(1);
    const t0 = performance.now();
    const step = (t) => { const x = Math.min(1, Math.max(0, (t - t0 - 600) / 5200)); draw(ease(x)); if (x < 1) frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
  };
  draw(still ? 1 : 0);
  document.fonts?.ready.then(() => draw(shown));
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); play(); } }, { threshold: 0.5 }).observe(canvas);
  canvas.parentElement.querySelector('[data-again]').onclick = play;
  document.addEventListener('plan', (e) => { p = e.detail; cancelAnimationFrame(frame); draw(1); });
  addEventListener('resize', () => draw(shown));
  canvas.drawAt = draw; // 시연 영상에서 한 장면씩 그릴 때 쓴다
}
