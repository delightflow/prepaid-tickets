// DART 공시에서 회사를 사업자번호로 확인하고 감사보고서 원문의 표 줄을 읽는 모듈 (자료 만들 때만 쓴다)
import { inflateRawSync } from 'node:zlib';

const API = 'https://opendart.fss.or.kr/api';
const key = () => { if (!process.env.DART_API_KEY) throw new Error('DART_API_KEY 환경변수가 없습니다.'); return process.env.DART_API_KEY; };
const call = async (route, params) => {
  for (let i = 0; ; i++) {
    try { return await fetch(`${API}/${route}?${new URLSearchParams({ crtfc_key: key(), ...params })}`, { signal: AbortSignal.timeout(40000) }); } catch (e) { if (i === 2) throw new Error(`DART에 닿지 못했습니다 (${e.name})`); await new Promise((r) => setTimeout(r, 1500)); }
  }
};
export const json = async (route, params) => (await call(route, params)).json();

function unzip(b) {
  if (b.readUInt16LE(0) !== 0x4b50) throw new Error(`DART가 파일 대신 답한 말: ${b.toString('utf8').replace(/<[^>]+>/g, ' ').trim().slice(0, 120)}`);
  const files = [];
  const end = b.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  for (let n = b.readUInt16LE(end + 10), c = b.readUInt32LE(end + 16); n--;) {
    const [method, size, a, x, k, at] = [b.readUInt16LE(c + 10), b.readUInt32LE(c + 20), b.readUInt16LE(c + 28), b.readUInt16LE(c + 30), b.readUInt16LE(c + 32), b.readUInt32LE(c + 42)];
    const from = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28);
    const d = b.subarray(from, from + size);
    files.push(method ? inflateRawSync(d) : d);
    c += 46 + a + x + k;
  }
  return files;
}
const zip = async (route, params) => unzip(Buffer.from(await (await call(route, params)).arrayBuffer()));
const text = (d) => (/encoding="?euc-kr/i.test(d.toString('latin1', 0, 200)) ? new TextDecoder('euc-kr').decode(d) : d.toString('utf8'));

/** 회사 이름 → 고유번호 목록 */
export async function corpCodes() {
  const xml = text((await zip('corpCode.xml', {}))[0]);
  return [...xml.matchAll(/<corp_code>(\d+)<\/corp_code>\s*<corp_name>([^<]*)<\/corp_name>/g)].map((m) => ({ code: m[1], name: m[2] }));
}
export const document = async (report) => (await zip('document.xml', { rcept_no: report })).map(text).join('\n');

/** 표의 줄들: [첫 칸, 나머지 칸...] */
export const rows = (xml) => [...xml.matchAll(/<TR[\s\S]*?<\/TR>/gi)].map((m) => [...m[0].matchAll(/<(TD|TE|TH|TU)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((x) => x[2].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()).filter(Boolean));
export const number = (s) => (/^\(?-?[\d,]+\)?$/.test(s) ? Number(s.replace(/[(),-]/g, '')) * (/^\(|^-/.test(s) ? -1 : 1) : null);
