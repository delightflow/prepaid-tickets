# 먼저 낸 돈

AI가 추천한 헬스장, 학원, 상조, 결혼정보 회사에 **돈을 먼저 내기 전에** 써 보는 웹 서비스입니다. 금액과 기간을 넣고 표를 뜯으면 아직 못 받은 돈, 그만둘 때의 기준액, 지금 할 일이 바뀝니다.

GenRank.com 개발·영상 공모전 2027 개발 트랙 출품작입니다.

![휴대폰 첫 화면](docs/shots/mobile.png)

## 하는 일
1. 업종을 고르면 이번 주 AI 답에 나온 곳과 AI가 실제로 한 말이 나옵니다.
2. 금액, 기간, 할부를 넣고 쓴 만큼 표를 뜯습니다.
3. 냈지만 못 받은 돈과 환급 기준이 바로 바뀌고, 물어볼 말을 복사하거나 달력에 넣을 수 있습니다.
4. 공시와 이은 곳은 여러 사람이 먼저 낸 돈을 감사보고서 원문과 함께 봅니다.
5. 공시가 없는 동네 가게는 계약서의 사업자등록번호로 국세청 상태를 확인합니다.

## GenRank.com에서 쓰는 것
| API | 쓰는 곳 |
|---|---|
| `GET /api/v2/runs` | 끝난 측정 주 찾기 |
| `GET /api/v2/categories/{key}/questions` | 네 업종의 질문 목록 |
| `GET /api/v2/questions/results` | 질문마다 AI 답의 글, 추천한 이름, 모델 |

받은 응답은 `.cache`에, 거기서 세고 고른 결과는 `data/weeks`에 둡니다. 둘 다 저장소에는 올리지 않습니다. 저장소에는 구조를 보여 주는 [`data/example.json`](data/example.json)만 있고, 그 안의 이름과 답은 지어낸 것입니다.

### 내 키로 자료 만들기
1. [GenRank.com](https://www.genrank.com/ko-kr)에서 API 키를 받아 저장소 밖의 파일에 `GENRANK_API_KEY=...`로 적습니다.
2. `node --env-file=파일 scripts/collect.js`를 실행합니다. 질문 하나가 1건이고, 네 업종을 모두 받으면 90건쯤 씁니다. 같은 주는 다시 묻지 않습니다.
3. `npm run build`를 하면 `data/weeks`의 가장 새 주로 만듭니다.

### 세는 방법
- 답의 본문을 문장으로 나누고 출처 목록, 표, 주소를 뺍니다.
- `환불|위약금|중도 해지|해약`이 한 번이라도 나온 답을 "환불이나 위약금을 말한 답"으로 셉니다. 문장이 여러 개여도 답 하나는 하나입니다. 미사용 장례용품이나 체험 수업의 환불, 환불 보장 광고는 뺍니다. 규칙은 [`src/answers.js`](src/answers.js)에 있습니다.
- 브랜드가 나온 답의 수는 `role`이 `answer`인 이름만 셉니다. 품질이나 판매 순위가 아닙니다.

## 그 밖의 자료
- **금융감독원 DART**: 감사보고서와 사업보고서의 선수금, 선수수익, 계약부채, 부금 계정. 브랜드 홈페이지의 사업자등록번호가 법인 번호와 같을 때만 잇습니다. `npm run reports`가 원문과 한 줄씩 다시 맞춥니다.
- **국세청 사업자등록 상태조회**(공공데이터포털): `api/status.js`가 대신 묻습니다. 번호와 접속 주소를 남기지 않습니다.
- **국가법령정보센터, 공정거래위원회**: 환급 기준과 할부 지급 거절. 대조표는 [`context-notes.md`](context-notes.md)에 있습니다.

## 실행
Node.js 22 이상이 필요합니다.

```bash
npm install
npm run build     # dist를 만든다. data/weeks가 없으면 예시 자료를 쓰고 쪽마다 예시라고 적는다
npm start         # http://localhost:4175
npm test
npm run check     # 제목, canonical, 공유 그림, 구조화 정보, 링크 검사
```

새 주를 받거나 번호 확인을 쓰려면 환경변수가 필요합니다.

| 이름 | 쓰는 곳 |
|---|---|
| `GENRANK_API_KEY` | `npm run collect` |
| `DART_API_KEY` | `npm run reports` |
| `DATA_GO_KR_KEY` | `api/status.js` (서버에서만) |
| `SITE_URL` | 배포 주소. Vercel에서는 저절로 잡힌다 |

## 만든 방법
코드와 글을 쓰는 데 Claude(AI)를 썼고, 회사 수치와 법령은 원문과 맞춰 확인했습니다. 글꼴은 IBM Plex Sans KR(OFL)입니다.

출처: [GenRank.com](https://www.genrank.com/ko-kr)
