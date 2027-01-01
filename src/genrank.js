// GenRank.com API v2를 호출하고 응답을 .cache에 저장하는 클라이언트 (서버·빌드 전용)
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://www.genrank.com/api/v2';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function createClient({ key = process.env.GENRANK_API_KEY, cacheDir = '.cache', perMinute = 20, fetchImpl = fetch, sleep = wait, log = () => {} } = {}) {
  if (!key) throw new ApiError(0, 'NO_KEY', 'GENRANK_API_KEY 환경변수가 없습니다.');
  let last = 0;
  const state = { quotaLeft: null, monthLeft: null, calls: 0 };

  /** scope를 주면 .cache/<scope>에 저장해 두고 다음부터는 저장한 것을 쓴다. */
  async function get(route, params = {}, { scope = null, cachedOnly = false } = {}) {
    const url = `${BASE}${route}?${new URLSearchParams({ language: 'ko', ...params })}`;
    const file = scope && path.join(cacheDir, scope, `${createHash('sha1').update(url).digest('hex')}.json`);
    if (file) {
      const kept = await readFile(file, 'utf8').catch(() => null);
      if (kept) return JSON.parse(kept);
    }
    if (cachedOnly) return null;
    for (let attempt = 1; ; attempt++) {
      const gap = last + 60_000 / perMinute - Date.now();
      if (gap > 0) await sleep(gap);
      last = Date.now();
      state.calls++;
      let res, body;
      try {
        res = await fetchImpl(url, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(60_000) });
        body = await res.json();
      } catch (e) {
        if (attempt < 3) { await sleep(5_000 * attempt); continue; }
        throw new ApiError(0, 'NETWORK', `GenRank.com API에 닿지 못했습니다 (${e.name}).`);
      }
      const num = (h) => (res.headers.get(h) == null ? null : Number(res.headers.get(h)));
      state.quotaLeft = num('X-Quota-Remaining') ?? state.quotaLeft;
      state.monthLeft = num('X-Quota-Month-Remaining') ?? state.monthLeft;
      if (res.ok) {
        if (file) {
          await mkdir(path.dirname(file), { recursive: true });
          await writeFile(file, JSON.stringify(body));
        }
        log(`${route} 200, 오늘 남은 건수 ${state.quotaLeft}`);
        return body;
      }
      const retryable = body.code === 'RATE_LIMITED' || res.status === 503;
      if (retryable && attempt < 4) { await sleep((num('Retry-After') ?? 30) * 1000); continue; }
      throw new ApiError(res.status, body.code ?? 'UNKNOWN', body.error ?? `HTTP ${res.status}`);
    }
  }
  return { get, state };
}
