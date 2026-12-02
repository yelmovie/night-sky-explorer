# 13 별빛 관측 연구소 · 세부 활동 고도화 (2026-12-01)

공통 지침: `../_shared/ACTIVITY-POLISH-2NDSEM-20261201.md` 4절 13번 줄. 브랜치 `activity-polish-20261201`.

## 1. 점검 방법

- 새 저장으로 홈 → 인트로 → 지도 → 다섯 장(10개 활동) → 중앙 코어까지 한 바퀴. 활동마다 힌트 3단계, 일부러 틀린 답, 바로 맞히는 길을 눌렀다.
- 도구: 헤드리스 Chrome(Playwright, `--mute-audio`, 1280×800) `.tmp/activity-polish-20261201/tour.mjs`. 캡처 158장과 화면 글 기록은 `.tmp/activity-polish-20261201/before/`(`tour.json`).
- 어사이드는 쓰지 않았다. 고정 화면 크기 캡처·소리 끔·프로젝트의 node 검증 스크립트 실행이 필요해서 공통 지침 8절의 세 번째 방법(Playwright 헤드리스)으로 갔다.
- 운영 시트 「이예리 선생님」 탭 13번 줄: 콘텐츠 링크 `https://night-sky-explorer.yelsam.workers.dev/`, 깃허브 `yelmovie/night-sky-explorer` — 배포 인자와 일치(2026-12-01 확인).
- 성취기준 원문은 `src/curriculum.js`(교육부 고시 제2022-33호 대조 기록 있음): [4과13-01] 달의 모양과 표면, 달의 위상변화 관찰 / [4과13-02] 태양계 구성원, 태양과 행성 조사 / [4과13-03] 별의 정의, 북극성 주변의 별자리 관찰.
- 어제(11-30) 손본 행성 조사(NASA 3D)와 밤하늘 관찰 비교는 다시 만들지 않고 기준 통과 여부만 봤다.

## 2. 점검 표

심각도: 상(막힘·과학 오류·말이 안 되는 로직·이어지지 않음) / 중(답을 미리 알려 줌·어려운 말·겹침·그림) / 하(소리·마감). 기준 글자는 공통 지침 3절 A~G.

| # | 활동 | 문제 | 기준 | 심각도 | 고칠 방법 | 결과 |
|---|---|---|---|---|---|---|
| 1 | 4a 별·행성 비교 | 천체 카드를 누르면 「태양빛을 반사해요」「스스로 빛을 내요」라고 결론을 글로 바로 말한다. 학생은 카드 8장을 누르기만 한다. 정작 가림판 빛 실험은 오른쪽 구석에 작게(태양·행성 그림 50px쯤) 있고 금성 하나만 시험한다. 별이 스스로 빛난다는 것은 보여 주지 않고 말로만 한다 | B·D·F | 상 | 실험을 화면의 주인공으로. 예상 → 가림판으로 태양빛 가리기 → 가린 채 여덟 천체를 하나씩 빛의 길에 놓아 「어두워졌다 / 그대로 빛난다」를 직접 봄 → 가림판 치우기 → 그 뒤에 「별」「반사」 이름 붙이기. 카드의 결론 문장 삭제 | 고침 |
| 2 | 5a 별 무리 관찰 | 아무 별이나 세 개 누르면 통과한다. 무엇을 관찰하는지 묻지 않는다(별 사이 간격·방향은 지시문에만 있음) | B·C | 상 | 별을 살펴본 뒤 「별들이 놓인 모양」을 고르는 관찰 문장 한 줄(위쪽: 지그재그, 아래쪽: 국자). 이미 지나간 저장에는 묻지 않음 | 고침 |
| 3 | 5a 북극성 찾기 | 눌러야 할 두 별에만 이름표(메라크·두베)가 붙어 있어 답이 보인다. 4학년에게 낯선 별 이름으로 지시한다. 찾은 뒤에는 별 이름 13개가 서로 겹쳐 읽을 수 없다 | D·E·F | 상 | 이름표 없이 「국자에서 손잡이 반대쪽 끝의 두 별」을 스스로 찾게(순서 무관). 틀리면 단계 힌트, 세 번째에는 두 별을 가리킴. 찾은 뒤에는 「북극성」 이름표만 | 고침 |
| 4 | 검증 스크립트 | `scripts/verify-playthrough.mjs`의 3장 흐름이 구름 닦기 → 특징 선택을 가정한다. 3D 조사가 기본이 된 뒤(11-30) 갱신되지 않았다 | 8절 | 상 | 3D 관찰 지점 찾기 흐름으로 갱신 | 고침 |
| 5 | 1a 달 포착 | 「두 사진을 비교하고 맞는 문장을 골라요」인데 두 사진이 같은 크기의 작은 썸네일이라 비교할 근거가 화면에 없다 | B·F | 중 | 질문이 뜨면 두 사진을 배율대로 나란히 크게 보여 줌 | 고침 |
| 6 | 1b 달 표면 비교 | 문장 셋 중 둘이 무엇을 골랐든 정답(「색이 달라요」「구덩이가 달라요」). 고른 두 곳과 상관없이 통과한다 | B | 중 | 고른 두 곳의 실제 그림 밝기를 재어 「어느 쪽이 더 어두운가」를 판정. 맞히면 본 것을 되짚어 줌 | 고침 |
| 7 | 2a·2b 달 변화 | 밝은 부분을 「약 10%」「35%」「처음 예상 60% · 관측 약 99%」로 말한다(백분율은 6학년 수학). | E·C | 중 | 낱말(가늘게 / 반보다 작게 / 반쯤 / 반보다 크게 / 거의 둥글게)로 | 고침 |
| 8 | 2b 예상과 비교 | 관측을 열면 「겹친 그림」이 기본인데 내 예상과 관측이 한 달에 겹쳐 어느 쪽이 내 것인지 구분이 안 된다(14일째는 보름달 하나만 보임). 지시문에 며칠째인지 없다 | B·F·A | 중 | 나란히 보기를 기본으로, 지시문에 날짜를 넣음 | 고침 |
| 9 | 3a·3b·4b | 틀릴 때마다 같은 힌트 한 줄만 반복된다 | D | 중 | 1번째 다시 볼 곳 → 2번째 비교할 단서 → 3번째 절반 함께 풀기 | 고침 |
| 10 | 3a 관찰 지점 설명 | 「대기 속 메테인이 붉은빛을 흡수해서」「흙 속의 철이 녹슬어서」 등 4학년 범위를 넘는 설명 | E·C | 중 | 보이는 모습 중심의 쉬운 말로 | 고침 |
| 11 | 3a 행성 조사 | 처음 들어가면 화성부터 골라져 있다(안내는 「수성~토성」) | A | 중 | 수성부터 | 고침 |
| 12 | 3b 선택 · 특징 묶기 | 「얼음형」, 수소·헬륨·암모니아 등 상위 학년 개념. 하는 동안 위 지시문은 「관측을 마쳤어요」 | C·E·A | 중 | 표면이 암석 / 기체 두 무리로(초등 수준), 쉬운 말, 선택 탐구 안내문 | 고침 |
| 13 | 4b 근거 판별 | 「빛의 근원」 같은 어려운 말. 4a에서 한 실험이 4b의 근거로 이어지지 않는다(「자료」가 무엇인지 모호) | E·A | 중 | 근거 보기를 4a 실험 결과와 같은 말로, 「관측 기록」에 그 천체의 실험 결과를 보여 줌 | 고침 |
| 14 | 모든 활동 | 끝나면 위 지시문이 「관측을 마쳤어요」「이번 관측을 기록했어요」로만 바뀐다. 방금 본 증거를 되짚어 주지 않는다 | D | 중 | 활동별로 본 것을 한 문장으로 되짚음 | 고침 |
| 15 | 완료 대화 창 | 「관측 기록 확보!」 창 뒤로 활동 화면의 글자·문장 카드가 비쳐 보인다 | F | 중 | 뒤 화면을 더 가림 | 고침 |
| 16 | 5b 내 패턴 기록 | 범례 「관찰 근거 확인 전」, 설명 없는 「기준선」 | E | 중 | 쉬운 말로, 기준선이 무엇인지 한 줄 | 고침(「기준선」은 음성 대사와 같은 낱말이라 두고, 옛사람들이 이은 선이라고 한 줄로 알려 줌) |
| 17 | 3b 참고 자료 | 「태양에서 떨어진 평균 거리 · 백만 km」만 있고 표를 어떻게 읽는지 없다 | E | 하 | 읽는 법 한 줄 | 고침 |
| 18 | 여러 활동 | 알림 띠(toast)가 다음 활동으로 넘어가도 남아 아래 버튼·안내를 가린다 | F | 하 | 활동이 바뀌면 지움 | 고침 |
| 19 | 활동 효과음 | 활동 안의 소리가 합성음 7종뿐이라 촬영·가림판·별 잇기·발견이 비슷하게 들린다 | G | 하 | CC0 라이브러리의 녹음 효과음을 조작별로 | 고침(조작 4곳에 CC0 녹음 연결. 기본 합성음은 공통 결정이라 유지) |
| 20 | 힌트 글 | 2a 첫 힌트가 지금 조작과 다르다(「‘이 모습 기록’을 눌러요」 — 지금은 날짜를 누르면 바로 담김). 4a·4b·5a 힌트는 바뀐 흐름과 맞춰야 함 | A·E | 하 | 지금 조작에 맞게 | 고침 |
| 21 | 2a·2b 모형 안내문 | 「오른쪽에서 왼쪽으로 보이는 순서는 화면 방향을 고정한 학습 모형의 순서예요」(어른 말투, 음성 있음) | E | 하 | 쉬운 말로(음성 다시 만들 수 있을 때만) | 고침(같은 목소리로 다시 생성) |
| 22 | 3a 그림 보기 | 그림 모드의 관측 구름이 네모난 흰 판으로 보인다(3D가 기본이라 일부러 바꿔야 보임) | F | 하 | 그대로 둘지 판단 | 그대로 둠(입체 모형이 기본이고 그림 보기는 선택. 구름 닦기는 2026-11-16에 넣은 조작이라 다시 만들지 않음) |

통과한 것(고치지 않음): 1a 조준·초점·배율 조작과 배율 오개념 질문, 2a 달 모양의 방향·순서(3·7·10일째 오른쪽이 밝고 커짐, 17·21·25일째 왼쪽이 남으며 작아짐 — 북반구 관측과 일치), 2a 「+1 두 날 비교」, 2b 예상 판정(자료 기반), 3a NASA 3D 모형과 관찰 지점 찾기, 3b 순서 맞추기(수성~해왕성 순서 맞음, 거리 자료는 NASA 값), 5a 별 배치(HYG 좌표, 카시오페이아와 북두칠성이 북극성을 사이에 두고 마주 봄), 5b 내 선·기준선 비교 판정, 코어 연결.


## 3. 고친 것 (활동별)

| 활동 | 무엇이 말이 안 됐나 | 어떻게 바꿨나 | 파일 |
|---|---|---|---|
| 1a 달 포착 | 두 사진을 비교하라면서 같은 크기 썸네일만 보여 줌 | 두 장을 담으면 망원경 자리에 두 사진을 찍은 배율 그대로 나란히 보여 주고 질문함. 마치면 「배율을 높이니 같은 달이 더 크게 보였어요」 | `moon-stages.js`, `activity-design.css` |
| 1b 달 표면 비교 | 무엇을 골랐든 통과 | 「더 어두운 곳은 어디인가요?」(①번 / ②번 / 비슷해요)를 고른 두 곳의 실제 그림 밝기로 판정. 차이 8 미만은 어느 쪽이든 받고, 12 이상이면 맞는 쪽만 받음 | `moon-brightness.js`(새), `scripts/build-moon-brightness.mjs`(새), `reflection-chips.js` |
| 2a·2b 달 변화 | 백분율, 구분 안 되는 겹친 그림, 날짜 없는 지시문 | 밝은 부분을 「가늘어요 · 반보다 작아요 · 반쯤이에요 · 반보다 커요 · 거의 둥글어요」로. 관측을 열면 내 예상과 관측 자료가 나란히(겹쳐 보기는 버튼). 지시문 「14일째 달은 어떤 모양일까요? 앞의 기록을 보고 만들어요」. 모형 안내문은 「우리나라에서 본 달의 모습이에요. 날짜는 연습용이라 실제 달력과 달라요」 | `drawing.js` `litWord`, `moon-stages.js`, `learning.js`, `progression.js`, `lunar-model.js` |
| 3a 행성 조사 | 화성부터 시작, 같은 힌트 반복, 어려운 설명 | 수성부터. 틀리면 1번째 「그림과 다시 비교」 → 2번째 「찾은 곳의 이름표를 다시 읽기」 → 3번째 보기를 절반(4개)으로. 관찰 지점 설명 7곳을 보이는 모습 중심으로 | `state.js`, `learning.js`, `space-stages.js`, `planet-spots.js` |
| 3b 태양계 구성 | 같은 힌트 반복, 선택 묶기가 상위 학년 개념 | 순서: 2번째 「조사 자료의 숫자가 작을수록 가깝다」 → 3번째 「○○보다 숫자가 작은 행성은 n개」. 묶기는 「땅이 단단한 행성 / 기체로 된 행성」 두 무리. 옛 저장의 얼음형은 기체 쪽으로 옮겨 열림. 참고 자료에 표 읽는 법 한 줄 | `data.js`, `state.js`, `learning.js`, `learning-flow.js`, `space-stages.js` |
| 4a 별·행성 비교 | 카드가 결론을 말해 주고 실험은 구석에 작게 | **실험 중심으로 다시 구성.** 예상(가림판으로 막으면 금성은?) → 가림판을 끌어 태양빛 길을 막음 → 가린 채 여덟 천체를 하나씩 빛의 길에 놓음(행성은 어두워지고 별은 그대로 빛남, 카드에 「가리면 어두움 / 가려도 빛남」이 남음) → 가림판 치우기 → 그 뒤에 「별」「반사」 이름 붙이기. 화면 아래 문장은 본 것만 말함(「목성이 어두워졌어요」). 가리지 않은 채 누른 천체는 기록되지 않음. 저장 형식은 그대로(`viewed`, `lightTrial`) | `space-stages.js`, `light-trial.js`, `learning.js`, `progression.js`, `activity-design.css` |
| 4b 근거 판별 | 「빛의 근원」, 4a와 이어지지 않는 근거 | 근거 보기를 실험에서 본 말로(「태양빛을 가려도 스스로 빛났어요」「태양빛을 받아야 빛났어요」「밝게 보였어요」「푸르거나 노랗게 보였어요」). 「관측 기록」에 그 천체의 가림판 실험 결과를 보여 줌. 틀리면 실험 떠올리기 → 관측 기록 보기 → 실험 결과를 함께 말해 줌(이름표는 말하지 않음). 맞히면 「금성: 태양빛을 받아야 빛났으니 행성이야! 태양빛을 반사한 거야」 | `data.js`, `learning-flow.js`, `learning.js`, `space-stages.js` |
| 5a 북극성 주변 관찰 | 아무 별이나 누르면 통과, 이름표가 답을 알려 줌, 겹치는 별 이름 | 별 무리를 살펴본 뒤 「별 다섯(일곱) 개가 놓인 모양은?」(지그재그 / 국자 모양 / 곧은 한 줄). 북극성 찾기는 이름표 없이 「국자 모양에서 손잡이 반대쪽 끝의 두 별」(순서 무관) → 한 칸 점선 → 「두 별 사이의 약 5배만큼 더 간 곳의 별」. 틀리면 단계 힌트(3번째에는 두 별에 점선 고리, 북극성 쪽은 다섯 칸 눈금). 찾은 뒤 이름표는 「북극성」만. 모양을 고르기 전에는 북극성 찾기가 진행되지 않고, 이미 지나간 옛 저장에는 묻지 않음(새 값 `drafts.pattern.shapes`) | `reflection-chips.js` `shapeChoices`, `progression.js` `shapePending`, `state.js`, `drawing.js`, `learning.js`, `space-stages.js` |
| 5b 내 패턴 기록 | 「관찰 근거 확인 전」, 설명 없는 기준선 | 범례 「비교 문장 고르기 전 / 고름 ✓」, 「기준선(노란 점선)은 옛사람들이 이은 카시오페이아자리예요」 | `space-stages.js`, `progression.js` |
| 모든 활동 | 「관측을 마쳤어요」만 나옴 | 활동마다 방금 본 것을 한 문장으로 되짚음(`progression.js` `recaps`) | `progression.js` |
| 활동 → 지도 연결 | 완료 대화 창 뒤로 글자가 비침, 알림 띠가 다음 활동까지 남음 | 대화 창 뒤를 더 어둡게, 활동이 바뀌면 알림 띠를 지움 | `activity-design.css`, `application.js` |

로직을 바꾼 곳의 테스트: `tests/activity-polish-20261201.test.js`(7개 — 1b 밝기 판정, 2장 낱말, 3b 옛 저장 옮김, 4a 관찰 문장·완료 조건, 4b 단계 힌트, 5a 모양 질문·옛 저장, 되짚기 문장). 바뀐 동작에 맞춰 기존 테스트 7개 파일과 검증 스크립트 4개(`verify-playthrough`·`verify-delivery-regressions`·`verify-stage-fit`·`verify-responsive`)를 고쳤다. 뒤의 둘은 11-30의 입체 모형 기본 전환도 반영했다.

## 4. 새 에셋과 출처

### 그림 2장 (GPT 이미지, `gpt-image` 잠금)

| 파일 | 쓰는 곳 | 프롬프트(영어 원문) | 참고 그림 |
|---|---|---|---|
| `public/assets/generated/light-shield.webp` (206×560, 투명) | 4a 가림판 | A single game prop on a fully transparent background: a tall narrow opaque light-blocking screen panel for a children's science experiment. Dark navy matte board, slim polished brass frame with small round rivets, standing upright on a short brass foot, seen straight from the front-side so it reads as a flat board that blocks light. Same painterly storybook style, warm brass and deep navy palette, soft rim light as the reference observatory art. Centered, whole object visible with margin, no shadow on the ground, no text, no letters, no logo, no stars, no background. | `rooms/ch4-starlight-deck.webp`, `generated/telescope-frame.webp` |
| `public/assets/generated/lumi-observer.webp` (409×520, 투명) | 4a 관찰자 루미 | The same cute moon rabbit character as the reference (grey-white bunny, navy beret with a crescent moon pin, navy coat), full body, standing and looking up into the sky through a small brass handheld telescope held to one eye, seen in three-quarter view facing upper right. Fully transparent background, same soft painterly children's storybook style and colors as the reference, centered with margin, no ground shadow, no text, no letters, no logo, no stars, no background. | `rabbit.webp`, `rooms/ch4-starlight-deck.webp` |

원본 PNG는 `references/generated/activity-polish-20261201/`. 두 장 모두 직접 열어 투명 배경(알파)과 내용을 확인했다. 글자 없음. 여백을 자르고 sharp로 WebP(품질 88)로 바꿨다. SVG `<image>`가 비율을 지켜 그리므로 늘어나지 않는다.

### 효과음 4개 (CC0 라이브러리)

`drop-01`(가림판 놓기), `drop-02`(천체를 맞는 자리에 놓기), `glass-clink-01`(행성 관찰 지점 찾기), `twinkle-01`(북극성 찾기). 가림판 치우기는 기존 `pickup-01`. 공용 라이브러리에 맞는 소리가 있어 ElevenLabs·Suno 효과음은 만들지 않았다(공통 지침 7절 순서 1). `src/sound.js` `mapCues`, 출처는 `public/assets/CREDITS.md` 2026-12-01 절.

### 음성 7줄 (ElevenLabs, 같은 목소리)

글이 바뀐 루미 대사: 힌트 4줄(`hint-s2b-2`, `hint-s4a-2`, `hint-s4b-2`, `hint-s5a`), 4b 오답 2줄(`retry-light`, `retry-half`), 달 모형 안내(`model-phase-scope`). `Aria – Bright & Youthful Korean`, `eleven_v4`, 공식 API(Creator 요금제 — 2026-12-01 구독 조회 결과). 받아쓰기 검수 7줄 모두 일치(match 1.0), -16 LUFS로 맞춤. 요청 ID·SHA-256은 `docs/VOICE-PROVENANCE-20261201.json`. 화면 글과 음성은 같은 문장이다(음성은 글로 찾아 재생하므로 어긋날 수 없고, `tests/narration.test.js`가 파일·글·SHA를 대조한다).

권리 기록: `docs/RIGHTS-LEDGER-20261121.md` 끝의 2026-12-01 절(I21 · S3 · A5).

## 5. 검증 (빌드 미리보기 `vite preview`, 헤드리스 Chrome · 소리 끔)

| 항목 | 결과 | 근거 |
|---|---|---|
| 단위 테스트 `npm test` | 190개 통과(시작 때 183개 + 새 7개) | 터미널 출력 |
| 빌드 `npm run build` | 통과 | 터미널 출력 |
| 처음부터 인증서까지 `scripts/verify-playthrough.mjs` | 24항목 통과, 페이지 오류 0 | `after/playthrough/playthrough.json` — 오답 뒤 고치기(1a·1b·2b·3a·4b·5a·5b), 새로고침·홈으로 나갔다 들어오기, 입체 모형 관찰 지점 찾기, 가림판 끌기, 인증서 PNG/PDF 포함 |
| 일부러 세 번 틀리는 길 | 열 활동 모두 막히지 않음, 단계 힌트가 3단계로 바뀜 | `tour.mjs` 캡처 `after/`(동작 줄임)·`after-final/`(동작 켬, 170장), 콘솔 오류 0 · 4xx 0 |
| 저장 3상태 | 새로 시작 / 고치기 전 코드가 쓴 중간 저장(2장 완료) / 고치기 전 코드가 쓴 전부 완료 저장 모두 열림. 전부 완료 저장으로 열 활동을 다시 열어도 다음 버튼이 살아 있고 새 질문을 다시 묻지 않음 | `saves.mjs` → `after/saves.json` 8항목 통과 |
| 중간에 나갔다 들어오기 | 4a 가린 상태·기록 유지, 5a 고른 모양 문장 유지 | 같은 파일 |
| 연타·드래그 중 손 떼기·터치와 키보드 동시 | 가림판 연타, 같은 별 연타(한 번만 기록), 가림판을 빛의 길 밖에 놓기, 동시 입력에서 오류 없음 | 같은 파일 |
| 납품 회귀 `scripts/verify-delivery-regressions.mjs` | 12항목 통과 + WebGL 끊김 뒤 같은 행성 그림 전환 통과 | `after/regressions/report.json` |
| 화면 맞춤 `scripts/verify-stage-fit.mjs` | 1280×800 · 1024×768 · 844×390 × 37장면 = 111장면, 문제 0(잘린 글·화면 밖 요소·가려진 조작 없음) | `after/stage-fit/report.json` + 캡처 눈 확인 |
| 지도 `scripts/verify-map-sky.mjs` | 저장 3상태 × 3화면 겹침 0, 메달 탭 입장, 악당 3타·카드 통과(지도 코드는 고치지 않음) | `after/run-all.log` |
| 새 에셋 응답 | 그림 2 · 효과음 4 · 음성 7 모두 200 | `after/saves.json` |
| 그림 비율 | 새 그림 2장은 SVG `<image>`(비율 유지)로만 그림. 원본 206×560 · 409×520 | 코드 + 캡처 |
| before/after | `.tmp/activity-polish-20261201/compare/`에 나란히 붙여 확인(1a·2b·4a·5a) | 눈 확인 |

확인하지 못한 것: 실물 태블릿 터치와 실제 학생 반응, 소리를 귀로 듣는 확인(파일 응답·받아쓰기·음량 수치만 확인), Safari. 어사이드는 쓰지 않았다(1절). 동작을 켠 최종 한 바퀴에서 2장 → 3장 지도 걷기가 스크립트의 9초 대기를 넘겨 그 한 줄만 시간 초과로 기록됐고(지도는 고치지 않음), 장면은 정상으로 이어졌다.

## 6. 그대로 둔 것

- 3a 입체 모형의 관찰 지점 이름표가 뒤에 고르는 특징 보기와 같은 낱말이다(「넓고 뚜렷한 고리」 등). 돌려서 직접 찾은 것을 기록으로 옮기는 단계로 보고 11-30 구성을 그대로 뒀다.
- 3a 그림 보기의 네모난 관측 구름(점검 표 22).
- 4b는 여덟 천체를 모두 판별해야 끝난다(완료 조건·저장 형식을 바꾸지 않음).
- 개념 영상 다섯 편, 지도 화면, 인증서, 저장 키.
- `src/settingsContent.js`의 `abilities`(쓰이지 않는 내보내기)와 교사용 문구의 「빛의 근원」.

## 7. 배포와 운영 확인 (2026-12-01 19:40 KST)

- 브랜치 `activity-polish-20261201` → `main` 빨리감기 합침 → 푸시 `6242403f..6061b0cd`.
- 배포: `deploy.sh 13 "13 nightsky" worker-own night-sky-explorer`(deploy-1 잠금). Cloudflare Worker `night-sky-explorer` 버전 `fd07a010-691e-4266-8779-73c47a7334bd`, 앱 커밋 `6061b0cd`.
- 운영 주소 https://night-sky-explorer.yelsam.workers.dev/ 응답 200. `cmp.sh`: `index.html`·`assets/index-DbmM7X-U.js`·`assets/index-Cy-KTaFe.css`·`assets/learning-ubeRBOww.js` 빌드 = 운영 SHA-256 MATCH. 새 그림 2장, 효과음(`drop-01`·`twinkle-01`), 음성(`el-hint-s4a-2-v2`·`el-model-phase-scope-v2`)도 빌드 = 운영 = 저장소 MATCH.
- 운영 주소에서 다시 누른 것(헤드리스 Chrome): `saves.mjs` 8항목 통과(새로 시작·옛 중간 저장·옛 완료 저장·4a 재입장과 연타·5a 새로고침·새 에셋 13개 200·콘솔 오류 0·4xx 0), 4a 예상 → 가리기 → 여덟 천체 → 치우기 → 「다음 활동으로」 열림, 5a 모양 문장 오답 → 정답 → 국자 끝 두 별(순서 바꿔) → 북극성 → 「다음 활동으로」 열림. 캡처 `.tmp/activity-polish-20261201/peek/live-*.png`.
- 그림 생성의 내장 임시 원본 2개는 화면 확인 뒤 지웠다(`gpt-image.sh -l`에 이 프로젝트 항목 0).
- 이 절과 `docs/reviews/RELEASE-REVIEW-20261201.md`는 배포 뒤에 쓴 문서 커밋이다(배포 스크립트는 `docs/`를 올리지 않으므로 운영 앱은 `6061b0cd`와 같다).

## 8. 2026-12-02 마무리 (브랜치 `activity-finish-20261202`)

시작 기준: `main` `ea623bb6`(120점 채점 세션의 커밋·배포 포함). 그 세션이 이미 고친 것(쓰이지 않던 4a 옛 CSS 154줄 삭제, 성취 기록, 1·3·5장 「먼저 예상해 봐요」, 3b 집기 소리, 큰 조작 대상)은 다시 하지 않았다.

### 고친 것

| 항목 | 무엇이 문제였나 | 어떻게 바꿨나 | 파일 |
|---|---|---|---|
| 음성과 지금 조작이 어긋난 대사 4줄 | `task-s2b`(「예상을 공개하면 겹쳐 볼 수 있어요」 — 지금은 나란히 보기가 기본), `task-s5a`(모양 고르기가 빠짐), `hint-s4a`(「가렸다가 다시 켜 보세요」), `hint-s3a-2`(「그림을 보고」 — 지금은 입체 모형에서 관찰 지점을 찾음) | 글을 지금 조작에 맞게 고치고 같은 목소리(`Aria`, `O2KReOFLpoR65nz6C9Se`, `eleven_v4`)로 다시 녹음. 받아쓰기 4줄 모두 일치, -16 LUFS. 210자 사용 | `src/voice-lines.js`, `src/companion.js`, `public/assets/audio/voices/el-{task-s2b,task-s5a,hint-s4a,hint-s3a-2}-v2.mp3`, `docs/VOICE-PROVENANCE-20261201.json` |
| 폰 가로(844×390)에서 4a·5a 관찰 대상이 작음 | 실험 그림 높이 약 110px, 별 지도 약 100px | 높이 480 이하에서 4a 천체 단추를 실험 옆 두 줄로, 5a 모양 질문을 별 지도 옆으로 옮겨 그림에 세로 자리를 줌(태양 그림 약 45px → 80px) | `src/activity-design.css` |
| 3a 그림 보기의 네모난 관측 구름 | 화면 칸 전체를 덮는 흰 네모 판 | 행성을 덮는 둥근 구름으로 보이게 가장자리를 흐림(문질러 걷는 판정은 그대로) | `src/activity-design.css` |
| 1a 키보드 초점 | Tab으로 망원경 시야에 와도 초점 표시가 금테 그림에 가려 안 보임(120점 측정 `noFocusRing`) | 렌즈 안쪽에 금빛 테두리 | `src/activity-design.css` |
| 쓰이지 않는 내보내기 | `settingsContent.js`의 `abilities`(어디서도 안 씀, 「빛의 근원」 문구 포함) | 삭제 | `src/settingsContent.js` |
| 낡은 음성 검증 | `scripts/verify-narration.mjs`가 4b 두 번째 오답(지금은 음성 없는 다음 단계 도움말)과 첫 화면의 연구 키트 단추(지금은 지도에만 있음)를 기대해 멈춤 | 이름표만 맞는 첫 오답은 새로 열어 확인, 연구 키트는 지도·설정 창의 단추로 | `scripts/verify-narration.mjs` |

### 고치지 않은 것과 이유

- **지도 키보드 미도달 2개(120점 C11)**: 「복구할 구역」 선택 칸과 그 옆 작업 칸은 닫힌 「지도 복구 작업대」 접이식 칸 안에 있다. 닫혀 있을 때 Tab이 닿지 않는 것은 정상 동작이고, 칸 제목(카메라 배지)에는 Tab이 닿는다. 2b의 6개도 「다시 비교하기」「내 모형 더 조절하기」 접이식 칸 안이다. 측정 방식의 오탐으로 판단했다.
- **지도 이름표 줌 125% 잘림(120점 C25)**: 1024×768·125%에서 「달 관측대」「별빛 관측 데크」 메달이 화면 밖(`off: true`)으로 측정된다. 카메라가 학생을 따라가는 지도라 먼 메달이 화면 밖에 있는 것이고, 전체 보기 버튼으로 모두 보인다(지도 문서의 기존 결정). 버그가 아니라 지도 디자인이라 그대로 뒀다.
- **개념 영상 4의 장면 단추 「빛의 근원」**: 영상 안에 같은 글이 그려져 있고 `tests/concept-films.test.js`가 영상과 단추를 대조한다. 영상은 다시 만들지 않기로 해서 그대로.
- **3a 관찰 지점 이름표와 특징 보기가 같은 낱말**: 돌려서 찾은 것을 기록으로 옮기는 단계로 둔 11-30 설계. 바꾸려면 활동 설계를 다시 정해야 한다(사용자 결정).
- **4b 여덟 천체 모두 판별**, **F5 다시 하기 도전**: 완료 조건·진행 로직을 바꾸는 일이라 지침 밖.
- **Safari**: 외장 SSD의 WebKit(`DevCaches/playwright/webkit-2215`)은 윈도우용이라 맥에서 못 띄운다. 맥용 WebKit을 받으려면 내려받기가 필요해서 하지 않았다.
- 실물 태블릿 터치, 귀로 듣는 소리, 교사 현장 검수, 학생 난이도·40분 수업, 저사양 태블릿.

### 검증 (빌드 미리보기, 헤드리스 Chrome · 소리 끔)

| 항목 | 결과 |
|---|---|
| `npm test` | 197개 통과 |
| `npm run build` | 통과 |
| 처음 → 인증서 `verify-playthrough` | 통과, 페이지 오류 0 |
| 납품 회귀 `verify-delivery-regressions` | 12항목 + WebGL 끊김 전환 통과 |
| 화면 맞춤 `verify-stage-fit` | 1280×800 · 1024×768 · 844×390 · **1920×1080** × 37장면 = 148장면 0건 |
| 지도 `verify-map-sky` | 저장 3상태 × 3화면 겹침 0, ALL OK |
| 음성 `verify-narration` | 29줄 끝까지 재생·글 일치, 겹침·Esc·실패 대체·연타·음소거·숨은 탭 통과(고친 스크립트) |
| 저장·재입장·연타 `saves.mjs` | 8항목 통과, 새 에셋 응답, 콘솔 오류 0 · 4xx 0 |
| 화면 눈 확인 | 폰 가로 4a·5a, 3a 둥근 구름, 1a 초점 테두리 캡처(`.tmp/activity-polish-20261201/peek/p4a-*`, `p5a-*`, `fog-*`, `focus5-*`) |
| Chrome 처음 → 코어 한 바퀴(동작 켬, 세 번 틀리는 길 포함) | 172장 캡처, 실패 단계 0, 콘솔 오류 0 · 4xx 0, 새 힌트 글 4줄이 힌트 창에 나옴(`after-final/tour.json`) |

### 배포와 운영 확인 (2026-12-02 12시대 KST)

- `activity-finish-20261202` → `main` 빨리감기 → 푸시 `ea623bb6..fa65605f`.
- `deploy.sh 13 "13 nightsky" worker-own night-sky-explorer`(deploy-1 잠금): Worker 버전 `c15ce285-82f0-411d-bdb9-0a943e7ee9cc`, 앱 커밋 `fa65605f`.
- 운영 대조: `index.html`·`assets/index-B4E3mjeV.js`·`assets/learning-CfAOdf8z.css`, 새 음성 4개 모두 빌드 = 운영 = 저장소 SHA-256 MATCH(배포 직후 1분쯤 엣지 전파 중 index와 음성 3개가 비어 있다가 일치, 이후 세 번 200 확인).
- 운영 주소에서 다시 누른 것: `saves.mjs` 8항목 통과, 폰 가로(844×390) 4a 예상 → 가리기 → 여덟 천체 → 치우기 → 「다음 활동으로」 열림, 5a 힌트 창에 새 글과 `task-s5a` 음성 연결.
