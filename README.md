# 먼저 낸 돈

새해 첫 주 헬스장 상담실에서 "오늘까지 12개월 120만 원"을 듣고 **카드를 꺼내기 직전에 여는 장부**입니다. 내가 낼 돈이 회사 장부의 ‘부채’ 칸에 적히고, 한 달 다닐 때마다 매출로 넘어가는 것을 눌러 봅니다.

**바로 눌러 보기: https://prepaid-tickets.vercel.app/** (로그인도 설치도 없습니다)

| 폭 320 | 폭 375 | 폭 390, 세 달 다닌 뒤 |
|---|---|---|
| ![폭 320 첫 화면](docs/shots/home-320.png) | ![폭 375 첫 화면](docs/shots/home-375.png) | ![표 세 장을 누른 화면](docs/shots/tapped-390.png) |

| 상조, 폭 375 | 찾는 이름이 없을 때 | GenRank.com API가 안 될 때 |
|---|---|---|
| ![상조를 고른 화면](docs/shots/funeral-375.png) | ![빈 결과](docs/shots/empty-375.png) | ![API 오류](docs/shots/error-375.png) |

세 폭 모두 가로로 넘치지 않습니다. 단추와 입력 칸은 높이 44px이 넘고, 상조처럼 표가 24장보다 많을 때의 작은 칸만 25px입니다. 움직임 줄이기 설정을 켜면 표가 날아가지 않습니다.

![데스크톱 화면](docs/shots/desktop.png)

## 찾은 사실
- 감사보고서와 사업보고서를 확인한 13개 회사가 모두, 먼저 받은 돈을 **부채**에 적었습니다. 이름은 선수금, 선수수익, 계약부채, 부금선수금, 부금예수금입니다. 더하면 4조 7,255억 원이고 이 가운데 4조 5,581억 원은 상조 두 곳입니다(2025년 12월 31일, 별도 재무제표).
- 상조를 물으면 AI 답 47개 가운데 14개가 선수금을 말합니다. 헬스장, 학원, 결혼정보를 물은 답 **456개에서는 0개**였습니다([GenRank.com](https://www.genrank.com/ko-kr) 12월 27일 주, 질문 84개).

선수금이 많다는 것은 회원이 많다는 뜻일 수 있습니다. 이 숫자로 회사의 좋고 나쁨을 말하지 않습니다.

## 써 보는 순서
1. 업종을 누릅니다. 재무상태표의 부채 줄이 그 업종 회사의 것으로 바뀝니다. 줄마다 DART 원문 링크가 있습니다.
2. 주홍 칸에 내가 낼 돈과 달 수를 적습니다.
3. 표를 누르면 그만큼 부채 칸에서 매출 칸으로 넘어갑니다. 상조는 장례를 치르기 전까지 넘어가지 않습니다.
4. 상담 창에 보낼 말을 복사하거나, 이 장부를 함께 등록할 사람에게 보냅니다.
5. 그만둘 때 돌려받는 기준은 접힌 칸에 있습니다. 동네 가게는 계약서의 사업자등록번호를 국세청에 확인합니다.

## 따로 열리는 주소
질문 84개, 이름 80곳, 업종 4개마다 쪽이 있고 제목, 설명, 공유 그림이 모두 다릅니다. 첫 화면의 HTML에 모든 쪽의 링크가 들어 있습니다.

| 종류 | 예 |
|---|---|
| 질문 | [가성비 좋은 헬스장은?](https://prepaid-tickets.vercel.app/q/gyms-offer-value-memberships-ko/), [결혼정보회사 순위 알려줘](https://prepaid-tickets.vercel.app/q/matchmaking-company-rankings/), [질문 모두](https://prepaid-tickets.vercel.app/q/) |
| 이름 | [스포애니](https://prepaid-tickets.vercel.app/b/%EC%8A%A4%ED%8F%AC%EC%95%A0%EB%8B%88/), [교원라이프](https://prepaid-tickets.vercel.app/b/%EA%B5%90%EC%9B%90%EB%9D%BC%EC%9D%B4%ED%94%84/), [이름 모두](https://prepaid-tickets.vercel.app/b/) |
| 업종 | [헬스장·PT](https://prepaid-tickets.vercel.app/c/gym/), [학원·강의](https://prepaid-tickets.vercel.app/c/class/), [상조](https://prepaid-tickets.vercel.app/c/funeral/), [결혼정보](https://prepaid-tickets.vercel.app/c/match/) |
| 확인 | [사업자등록번호](https://prepaid-tickets.vercel.app/number/), [계산과 숫자의 근거](https://prepaid-tickets.vercel.app/about/), [sitemap.xml](https://prepaid-tickets.vercel.app/sitemap.xml) |

AI 답의 수 옆에는 GenRank.com의 그 질문, 이름, 업종 쪽 링크와 측정 주를 함께 답니다.

## 안 될 때의 화면
| 때 | 화면의 말 |
|---|---|
| GenRank.com의 답이 3초 넘게 늦음 | GenRank.com의 답이 늦습니다. 저장해 둔 주를 먼저 보여 드립니다. |
| GenRank.com API 오류 | GenRank.com에 새 주가 있는지 묻지 못했습니다(오류 이름). 저장해 둔 주를 보여 드립니다. |
| 찾는 이름이 없음 | ‘가나짐’은 이번 주 AI 답에서 찾지 못했습니다. 다른 이름으로 찾거나, 계약서의 사업자등록번호로 확인해 보세요. |
| 공시와 잇지 못한 곳 | 장부 줄에 숫자 대신 "공시와 잇지 못함" |
| 금액을 비움 | 먼저 낼 돈을 넣어 주세요 |
| 국세청이 늦음, 오류, 너무 잦은 물음 | 기다려 달라는 말, 홈택스 링크, 잠시 뒤에 다시 눌러 달라는 말 |

말은 [`src/states.js`](src/states.js)와 [`public/app.js`](public/app.js)에 있고, [`/about/#states`](https://prepaid-tickets.vercel.app/about/#states)에서 모아 볼 수 있습니다.

## 다시 여는 때
- **달마다**: 담아 두면 지난 달 수만큼 표가 넘어가 있고, 첫 화면에 오늘 부채 칸에 남은 내 돈이 나옵니다. 달력에 남은 표를 세는 날과 끝나기 한 달 전을 넣을 수 있습니다.
- **주마다**: GenRank.com에 새 주가 나오면 맨 위의 측정 주 줄에 나옵니다. [`api/week.js`](api/week.js)가 `GET /api/v2/runs`에 묻고 여섯 시간 동안 저장합니다.

새 주의 답을 옮겨 오는 일은 저절로 되지 않습니다. `npm run weekly` 하나로 받기, 시험, 쪽 만들기, 검사를 마친 뒤 배포합니다.

## GenRank.com에서 쓰는 것
| API | 쓰는 곳 |
|---|---|
| `GET /api/v2/runs` | 끝난 측정 주 찾기, 화면 맨 위의 새 주 확인 |
| `GET /api/v2/categories/{key}/questions` | 네 업종의 질문 목록 |
| `GET /api/v2/questions/results` | 질문마다 AI 답의 글, 추천한 이름, 모델 |

받은 응답은 `.cache`에, 거기서 세고 고른 결과는 `data/weeks`에 둡니다. 둘 다 저장소에는 올리지 않습니다. 저장소에는 구조를 보여 주는 [`data/example.json`](data/example.json)만 있고, 그 안의 이름과 답은 지어낸 것입니다.

### 내 키로 자료 만들기
1. [GenRank.com](https://www.genrank.com/ko-kr)에서 API 키를 받아 저장소 밖의 파일에 `GENRANK_API_KEY=...`로 적습니다.
2. `node --env-file=파일 scripts/collect.js`를 실행합니다. 질문 하나가 1건이고, 네 업종을 모두 받으면 90건쯤 씁니다. 같은 주는 다시 묻지 않습니다.
3. `npm run build`를 하면 `data/weeks`의 가장 새 주로 만듭니다.

### 세는 방법
- 답의 본문을 문장으로 나누고 출처 목록, 표, 주소를 뺍니다.
- `선수금|선수수익|계약부채`가 한 번이라도 나온 답을 "이 줄을 말한 답"으로 셉니다.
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
npm start         # http://localhost:4175 (막혀 있으면 PORT=8475 npm start)
npm test
npm run check     # 제목, canonical, 공유 그림, 구조화 정보, 링크 검사
```

새 주를 받거나 번호 확인을 쓰려면 환경변수가 필요합니다.

| 이름 | 쓰는 곳 |
|---|---|
| `GENRANK_API_KEY` | `npm run collect`, `npm run weekly`, `api/week.js` (서버에서만) |
| `DART_API_KEY` | `npm run reports` |
| `DATA_GO_KR_KEY` | `api/status.js` (서버에서만) |
| `SITE_URL` | 배포 주소. Vercel에서는 저절로 잡힌다 |

## 만든 방법
코드와 글을 쓰는 데 Claude(AI)를 썼고, 회사 수치와 법령은 원문과 맞춰 확인했습니다. 글꼴은 IBM Plex Sans KR(OFL)입니다.

출처: [GenRank.com](https://www.genrank.com/ko-kr)
