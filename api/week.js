// GenRank.com에 새 측정 주가 나왔는지 대신 물어보는 서버 함수. 답을 저장해 두어 방문자가 늘어도 더 묻지 않는다.
const KEEP_MS = 6 * 60 * 60 * 1000;
const RETRY_MS = 10 * 60 * 1000;
const PER_DAY = 20; // 서버 하나가 하루에 물을 수 있는 수

export function createHandler({ key = () => process.env.GENRANK_API_KEY, fetchImpl = fetch, now = Date.now } = {}) {
  let kept = null, day = '', today = 0;
  const ask = async () => {
    try {
      const r = await fetchImpl('https://www.genrank.com/api/v2/runs?language=ko&weeks=4', { headers: { Authorization: `Bearer ${key()}` }, signal: AbortSignal.timeout(9000) });
      const body = await r.json();
      if (!r.ok) return { status: 502, body: { code: /^[A-Z_]{1,40}$/.test(body.code) ? body.code : 'UPSTREAM' } };
      const week = body.runs.filter((x) => x.status === 'completed' && x.scope === 'national').map((x) => x.week_start).sort().at(-1);
      return week ? { status: 200, body: { week } } : { status: 502, body: { code: 'NO_WEEK' } };
    } catch (e) { return { status: 502, body: { code: e.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK' } }; }
  };
  return async function handler(req, res) {
    const t = now(), d = new Date(t).toISOString().slice(0, 10);
    if (d !== day) { day = d; today = 0; }
    if (!kept || t - kept.at > (kept.status === 200 ? KEEP_MS : RETRY_MS)) {
      kept = { at: t, ...(!key() || today >= PER_DAY ? { status: 503, body: { code: 'UNAVAILABLE' } } : (today++, await ask())) };
    }
    res.statusCode = kept.status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', kept.status === 200 ? 'public, s-maxage=21600' : 'no-store');
    res.end(JSON.stringify(kept.body));
  };
}
export default createHandler();
