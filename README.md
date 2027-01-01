# 먼저 낸 돈

새해 첫 주 헬스장 상담실에서 "오늘까지 12개월 120만 원"을 듣고 **카드를 꺼내기 직전에 여는 장부**입니다. 내가 낼 돈이 회사 장부의 ‘부채’ 칸에 적히고, 한 달 다닐 때마다 매출로 넘어가는 것을 눌러 봅니다.

**바로 눌러 보기: https://prepaid-tickets.vercel.app/** (로그인도 설치도 없습니다)

| 1. 카드를 밉니다 | 2. 부채 칸이 차오릅니다 | 3. 다닌 달만큼 표를 누릅니다 |
|---|---|---|
| ![긁기 전, 폭 375](docs/shots/swipe-before-375.png) | ![미는 중, 폭 375](docs/shots/swipe-half-375.png) | ![석 달 뒤, 폭 390](docs/shots/swipe-after-390.png) |

| 가장 좁은 폭 320 | 회사의 같은 줄과 출처, 폭 375 | 상조, 폭 375 |
|---|---|---|
| ![폭 320](docs/shots/home-320.png) | ![회사 줄마다 GenRank.com과 DART 링크](docs/shots/lines-375.png) | ![상조](docs/shots/funeral-375.png) |

| 답이 늦을 때 | API 오류 | 빈 결과 |
|---|---|---|
| ![늦음](docs/shots/slow-375.png) | ![오류](docs/shots/error-375.png) | ![빈 결과](docs/shots/empty-375.png) |

![데스크톱 화면](docs/shots/desktop.png)

## 찾은 사실
- 감사보고서와 사업보고서를 확인한 13개 회사가 모두, 먼저 받은 돈을 **부채**에 적었습니다. 이름은 선수금, 선수수익, 계약부채, 부금선수금, 부금예수금입니다. 더하면 4조 7,255억 원이고 이 가운데 4조 5,581억 원은 상조 두 곳입니다(2025년 12월 31일, 별도 재무제표).
- 헬스장, 학원, 결혼정보를 물은 AI 답 **456개 가운데 먼저 낸 돈을 가리키는 낱말이 나온 답은 0개**였습니다. 상조를 물은 답에서는 47개 가운데 19개입니다([GenRank.com](https://www.genrank.com/ko-kr) 12월 27일 주, 질문 84개).
  - 센 낱말: 선수금, 선수수익, 계약부채, 부채, 예수금, 예치금, 선납, 선불, 선결제, 먼저 낸 돈, 미리 낸 돈, 먼저 받은 돈, 미리 받은 돈.
  - 이 낱말 없이 "먼저 내고", "먼저 결제해"라고 풀어 쓴 답이 456개 가운데 2개 있고, 폐업이나 보증보험을 말한 답이 8개 있습니다. 0개에는 넣지 않고 화면에도 따로 적었습니다.

선수금이 많다는 것은 회원이 많다는 뜻일 수 있습니다. 이 숫자로 회사의 좋고 나쁨을 말하지 않습니다.

## 써 보는 순서
1. 카드를 오른쪽으로 밉니다. 미는 만큼 ‘부채’ 칸이 차오르고 ‘매출’ 칸은 0원 그대로입니다. 톡 누르기만 해도 긁힙니다.
2. 찍혀 나온 표를 다닌 달만큼 누릅니다. 누른 만큼 매출로 넘어갑니다. 상조는 장례를 치러야 넘어갑니다.
3. 금액, 달 수, 업종을 내 것으로 바꿉니다. 아래에는 그 업종 회사들이 공시한 같은 줄이 있습니다.
4. 상담 창에 보낼 말을 복사하거나, 이 장부를 함께 등록할 사람에게 보냅니다.
5. 그만둘 때 돌려받는 기준은 접힌 칸에 있습니다. 동네 가게는 계약서의 사업자등록번호를 국세청에 확인합니다.

## 휴대폰 화면
| 무엇 | 어떻게 |
|---|---|
| 순서 | 한 줄 제목 → 업종 → 금액과 달 수 → 카드 → 매출·부채 두 칸 → 표. 폭 375, 높이 812에서 여기까지 한 화면에 들어옵니다 |
| 색 | 진초록은 책상, 흰색은 장부, 주홍은 내 돈에만 씁니다. 회사 숫자에는 색을 쓰지 않습니다 |
| 글꼴 | IBM Plex Sans KR. 본문 16px, 부채 칸 31px, 금액은 자릿수 폭이 같은 숫자 |
| 손 | 카드는 148×76px. 반 넘게 밀면 끝까지 가고 덜 밀면 돌아옵니다. 카드 위에서 위아래로 쓸면 화면이 넘어갑니다. 단추와 입력 칸은 44px 이상이고, 24장이 넘는 표만 25px입니다 |
| 폭 | 320, 375, 390px에서 가로 넘침이 없습니다 |
| 그 밖 | 카드는 글쇠로도 긁을 수 있고, 움직임 줄이기 설정을 켜면 바로 결과가 나옵니다 |

배치와 여백은 [`public/style.css`](public/style.css)에 있습니다.

## 따로 열리는 주소
질문 84개, 이름 80곳, 업종 4개마다 쪽이 있고 제목, 설명, 공유 그림이 모두 다릅니다. 첫 화면의 HTML에 모든 쪽의 링크가 들어 있습니다.

| 종류 | 예 |
|---|---|
| 질문 | [가성비 좋은 헬스장은?](https://prepaid-tickets.vercel.app/q/gyms-offer-value-memberships-ko/), [결혼정보회사 순위 알려줘](https://prepaid-tickets.vercel.app/q/matchmaking-company-rankings/), [질문 모두](https://prepaid-tickets.vercel.app/q/) |
| 이름 | [스포애니](https://prepaid-tickets.vercel.app/b/%EC%8A%A4%ED%8F%AC%EC%95%A0%EB%8B%88/), [교원라이프](https://prepaid-tickets.vercel.app/b/%EA%B5%90%EC%9B%90%EB%9D%BC%EC%9D%B4%ED%94%84/), [이름 모두](https://prepaid-tickets.vercel.app/b/) |
| 업종 | [헬스장·PT](https://prepaid-tickets.vercel.app/c/gym/), [학원·강의](https://prepaid-tickets.vercel.app/c/class/), [상조](https://prepaid-tickets.vercel.app/c/funeral/), [결혼정보](https://prepaid-tickets.vercel.app/c/match/) |
| 확인 | [사업자등록번호](https://prepaid-tickets.vercel.app/number/), [계산과 숫자의 근거](https://prepaid-tickets.vercel.app/about/), [sitemap.xml](https://prepaid-tickets.vercel.app/sitemap.xml) |

쪽마다 제목과 공유 그림이 다릅니다. [`scripts/build.js`](scripts/build.js)의 `page()`가 쪽의 내용으로 만들고, `npm run check`가 겹치는 제목과 설명이 없는지 봅니다.

| [`/c/match/`](https://prepaid-tickets.vercel.app/c/match/) | [`/q/gyms-offer-value-memberships-ko/`](https://prepaid-tickets.vercel.app/q/gyms-offer-value-memberships-ko/) | [`/b/교원라이프/`](https://prepaid-tickets.vercel.app/b/%EA%B5%90%EC%9B%90%EB%9D%BC%EC%9D%B4%ED%94%84/) |
|---|---|---|
| ![결혼정보 공유 그림](docs/shots/og-c.png) | ![질문 공유 그림](docs/shots/og-q.png) | ![이름 공유 그림](docs/shots/og-b.png) |

## 수 옆의 GenRank.com 링크
| 화면의 수 | 가는 곳 |
|---|---|
| 업종의 AI 답 수, 낱말이 나온 답 수 | 그 업종 쪽 `genrank.com/ko-kr/c/…` |
| 회사 줄과 이름 목록의 "AI 답 24개" | 그 이름 쪽 `genrank.com/ko-kr/e/…` |
| 질문 목록의 "AI 답 6개", AI의 말 인용 | 그 질문 쪽 `genrank.com/ko-kr/q/…` |

링크 글자에 측정 주를 함께 적습니다. 예: "AI 답 24개 GenRank.com 12월 27일 주". 만드는 곳은 [`src/view.js`](src/view.js)의 `from()`입니다.

## 안 될 때의 화면
| 때 | 화면의 말 |
|---|---|
| GenRank.com의 답이 3초 넘게 늦음 | GenRank.com 답이 늦습니다. 저장해 둔 주를 먼저 보여 드립니다. |
| GenRank.com API 오류 | GenRank.com 새 주가 있는지 묻지 못했습니다(오류 이름). 저장해 둔 주를 보여 드립니다. |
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
- 먼저 낸 돈을 가리키는 낱말 13개(위의 목록) 가운데 하나라도 나온 답을 셉니다. "먼저 내고"처럼 풀어 쓴 답은 따로 셉니다.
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
