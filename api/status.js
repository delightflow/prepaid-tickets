// 사업자등록번호 하나를 국세청 상태 조회에 대신 물어보는 서버 함수. 번호와 접속 주소를 기록하지 않는다.
import { createHash, randomBytes } from 'node:crypto';
import { bizNumber } from '../src/money.js';

const PER_MINUTE = 6; // 한 사람이 1분에 물을 수 있는 수
const PER_DAY = 800; // 서버 하나가 하루에 물을 수 있는 수
const KEEP_MS = 6 * 60 * 60 * 1000;

export function createHandler({ key = () => process.env.DATA_GO_KR_KEY, fetchImpl = fetch, now = Date.now } = {}) {
  const salt = randomBytes(16); // 서버가 켜질 때마다 바뀐다
  const mix = (x) => createHash('sha256').update(salt).update(x).digest('hex');
  const kept = new Map(); // 섞은 번호 → 국세청 답
  const people = new Map();
  let day = '', today = 0;
  return async function handler(req, res) {
    const send = (status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };
    if (req.method !== 'POST') return send(405, { code: 'POST_ONLY' });
    const b = bizNumber((typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : req.body)?.b ?? '');
    if (!b) return send(400, { code: 'BAD_NUMBER' });
    const t = now();
    const who = mix(String(req.headers['x-forwarded-for'] ?? req.socket?.remoteAddress ?? '').split(',')[0]);
    const recent = (people.get(who) ?? []).filter((x) => t - x < 60000);
    if (recent.length >= PER_MINUTE) return send(429, { code: 'SLOW_DOWN' });
    if (people.size > 2000) people.clear();
    people.set(who, [...recent, t]);
    const old = kept.get(mix(b));
    if (old && t - old.at < KEEP_MS) return send(200, old.body);
    const d = new Date(t).toISOString().slice(0, 10);
    if (d !== day) { day = d; today = 0; }
    if (!key() || today >= PER_DAY) return send(503, { code: 'UNAVAILABLE' });
    today++;
    try {
      const r = await fetchImpl(`https://api.odcloud.kr/api/nts-businessman/v1/status?serviceKey=${encodeURIComponent(decodeURIComponent(key()))}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ b_no: [b] }), signal: AbortSignal.timeout(9000) });
      const x = (await r.json()).data?.[0];
      if (!r.ok || !x) return send(502, { code: 'UPSTREAM' });
      const body = { state: ['01', '02', '03'].includes(x.b_stt_cd) ? x.b_stt_cd : 'none', tax: x.b_stt_cd ? x.tax_type : '', end: x.end_dt ?? '' };
      if (kept.size > 1000) kept.clear();
      kept.set(mix(b), { at: t, body });
      return send(200, body);
    } catch { return send(502, { code: 'UPSTREAM' }); }
  };
}
export default createHandler();
