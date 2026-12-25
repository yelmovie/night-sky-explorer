# 별빛 관측 연구소 MVP 인계

## 2026-12-25 활동 고도화(`_shared/cross-analysis-prompts/13.md`의 할 일 1~5) — 진행 중, 운영 반영은 조율 채팅

- **할 일 4. 별·행성 가르기에서 겹치는 물음 줄이기 — 끝.** 같은 천체의 빛을 4a 실험, 4b 칸 고르기, 4b 「까닭」 고르기로 세 번 묻던 것을 두 번으로 줄였다. 칸마다 있던 「까닭」 물음은 없앴다(칸에 맞게 놓으면 까닭이 저절로 적힌다. 저장 모양 `answers[id] = {kind, reason}`은 그대로).
  - 4a는 여섯 천체(태양·시리우스·금성·목성·북극성·화성)를 가려 본다(`src/data.js` `labBodies`). 4b에는 이 여섯에 이름 없는 빛 두 개(「푸른 빛」=베가, 「노란 빛」=토성)가 더 나오고, 가운데 「가림판」 자리에 먼저 놓아 봐야 나눌 수 있다(`src/learning.js` `sortbin-shield`). 이름은 맞게 나눈 뒤에 나온다.
  - 틀리면 1번째 「어? 가림판 실험에서 이 빛은 어땠나요?」, 2번째부터 「가림판을 다시 끼워 볼까요?」로 다시 볼 곳만 말한다. 규칙(별은 스스로 빛나고 행성은 태양빛을 반사한다)은 모두 나눈 뒤 제목에만 나온다.
  - 사실 확인: 베가 「푸른색의 0.0등성」(astro.kasi.re.kr/learning/pageView/5324), 토성 「노란색 구름 띠」(kasi.re.kr/publication/post/newsMaterial/2343). 둘 다 한국천문연구원 글을 직접 열어 봤다.
  - 옛 저장: 토성·베가를 4a에서 이미 가려 본 기록, 까닭까지 고른 기록 모두 이어진다(`tests/upgrade-20261225.test.js`).
  - 새 그림 `sky-light-blue·yellow·dark.webp`(원본 `references/generated/upgrade-20261225/sky-light.png`), 새 음성 2줄(`docs/VOICE-PROVENANCE-20261225.json`). 쓰지 않게 된 옛 음성은 배포에서 뺀다(`scripts/clean-build-metadata.mjs`).
  - 검증(빌드 파일, 소리 끔): `npm test` 244/244, `npm run build`, `verify-playthrough`·`verify-education`·`verify-delivery-regressions`·`verify-narration` 통과·오류 0. 어사이드 1280×800·1180×820·1024×768·800×1280·915×412에서 겹침·잘림 없음(가림판 자리에 태양 그림을 넣기 전 화면), 태양 그림을 넣은 뒤는 앱 안 브라우저 1280×800.
- **할 일 5. 북극성 찾기: 몇 칸일지 먼저 말하기 — 끝.** 5a 「북극성 찾기」에서 국자 끝 두 별을 고르면 깃발부터 꽂는다(별이든 빈 하늘이든 아무 데나). 꽂아야 노란 손잡이와 점선 자가 나오고, 어디에 꽂아도 진행된다. 찾으면 내 깃발에서 북극성까지 붉은 점선이 그려지고 「5칸 차이」라고 나온다(딱 맞으면 「내 깃발이 딱 맞았어요!」).
  - 한 칸 = 두 별 사이. 깃발 자리와 칸 수는 `src/drawing.js` `polarisGuide`·`polarisGap`·`guessFlag`, 꽂기는 `src/learning.js` `plant`. 깃발은 화면에만 두고 저장하지 않는다(저장 모양 `polaris:{pointers,found}` 그대로). 옛 저장에서 이미 찾은 기록은 찾은 화면으로 열린다.
  - 북극성을 가운데 둔 원 두 개는 찾은 뒤에만 그린다. 먼저 보이면 원의 한가운데가 답을 알려 준다.
  - 새 그림 `guess-flag.webp`(원본 `references/generated/upgrade-20261225/guess-flag.png`), 새 음성 3줄(`el-*-s5a-polaris*-v2.mp3`, `docs/VOICE-PROVENANCE-20261225.json`). 옛 음성 3줄은 배포에서 뺀다.
  - 교사 안내서의 5a 줄·확인 기준과, 옛 설명이던 1a 배율(1.3~3배)·「달빛 길은 선택 보너스」(지금은 2장 기록을 완성하기 전에 지나는 길)를 실제 화면에 맞췄다.
  - 검증(빌드 파일, 소리 끔): `verify-playthrough`·`verify-education`·`verify-delivery-regressions`·`verify-narration` 통과·오류 0(깃발 흔들림을 고치기 바로 전 빌드), 앱 안 브라우저 1280×800·1024×768·800×1280·915×412에서 깃발·점선·칸 수가 잘리지 않음.
- **할 일 1. 달빛 길: 먼저 고르고, 그다음 달리기 — 끝.** 문은 길 가운데 하나이고, 그 앞에 달 등불이 두세 개 서 있다. 표지판 날짜와 같은 달 등불을 들고 가야 문이 열린다. 빈손으로 부딪히면 「먼저 달 등불을 하나 들어요.」만 나오고 문은 그대로라, 문마다 차례로 부딪히는 방법으로는 첫 관문도 넘지 못한다.
  - 판정 `src/moon-path.js` `judgeDoor(gate, held, misses)`(빈손과 틀린 달을 다르게 말한다), 자리 `src/moon-run-course.js` `lanternXs`, 그리기 `src/moon-run-stage.js`, 화면과 카드 방식 `src/moon-path-ui.js`. 「달 카드로 문 열기」도 달 고르기 → 문 누르기 두 단계로 같다.
  - 지난 관문 수를 `state.pathPassed`(0~6, 없는 옛 저장은 0)에 적는다. 나갔다 오거나 새로 고쳐도 마지막으로 지난 관문 다음에서 시작하고, 다 지나면 0으로 돌아간다. `bonus.path`(`''`/`'done'`)는 그대로다.
  - 새 그림 `run-stage/moon-lantern.webp`(원본 `references/generated/upgrade-20261225/moon-lantern.png`), 새 음성 3줄(`el-*-s2b-path*-v2.mp3`, `docs/VOICE-PROVENANCE-20261225.json`). 옛 음성 3줄은 배포에서 뺀다.
  - `verify-playthrough`는 화면 크기를 바꾼 직후 달이 자리를 잡기 전에 눌러 첫 누르기를 잃는 때가 있어, 자리가 멈춘 뒤에 누르게 했다.
  - 검증(빌드 파일, 소리 끔): `npm test` 249/249, `verify-moon-path`(빈손·틀린 달·나갔다 이어 가기·여섯 관문을 키보드 1280×800과 터치 1024×768로, 카드 방식, 3D를 못 쓰는 기기, `pathPassed`가 없는 옛 저장), `verify-playthrough`, `verify-narration` 통과·오류 0. 카드 화면은 앱 안 브라우저 1280×800·1024×768·800×1280·915×412에서 잘림·겹침 없음.

## 2026-12-24 「실제가 아니다」 안내 정리·다음 단추·스테이지 흐름 점검 — `81bd9f4f` 운영 반영, 4b 되묻기 목소리는 커밋·푸시(운영 반영은 조율 채팅)

- **「실제가 아니다」·「학습 모형」 안내는 설정 창에만 둔다(사용자 지시).** 지도의 「실제 별자리가 아니에요」, 달 비교 창, 2a·2b·3b·4a·4b, 달빛 길, 기록 창, 2·3장 개념영상에서 뺐다. 설정의 학생 안내에 「달은 우리나라에서 본 모습이고, 날짜는 연습용이라…」를 모았다(`src/settingsContent.js`). 새 화면에도 다시 넣지 않는다(회귀 테스트 `tests/next-button-20261224.test.js`). 남긴 것: 설정 창의 교사용 안내, 화면에 보이지 않는 읽어 주는 이름(「달 학습 모형」), 4a 「태양을 직접 보지 않아요」(안전 안내라 실험하는 동안 보인다).
- **2a에 다음 단추가 없어 보이던 것**: 여섯 날을 다 담기 전에는 단추가 꺼진 채 흐리고(투명도 .65) 눌러도 아무 말이 없었다. 이제 모든 활동에서 잠긴 단추도 또렷하고 자물쇠가 붙으며, 누르면 여는 방법을 말한다(「달을 4번 더 담으면 열려요.」). `src/learning.js` `#stage-next`는 `disabled` 대신 `aria-disabled`, `src/application.js` `tellLock`, `src/ui.js` `nextLabel`, 이유 문장은 `src/progression.js`.
- 흐름: 잠긴 단추 이름은 바로 다음에 할 일이다(1b 다음 비교 카드로, 2b 24일째 예상으로 → 달빛 길 달리기, 5a 아래쪽 별 무리로 → 북극성 찾기로). 2a 제목이 누를 날짜를 말하고 「담은 달 n/6」, 4b 「나눈 천체 n/8」이 보인다. 2b에서 연 달빛 길은 「기록 완성하러 가기」로 끝난다. 안내 띠는 가로에서 맨 아래 줄 가운데, 세로에서 단추 위에 떠서 단추와 기록을 가리지 않는다(`src/activity-design.css`).
- 쉬운 말(모두 음성이 없는 글): 단계 이름 달 사진 찍기·달 모양 예상·태양계 만들기·별·행성 나누기, 기록 이름 날짜별 달 모양 기록·태양계 조사 기록·별과 행성 구별 기록, 「관측 데이터 확보」 → 「모은 관측 기록」. 「판별 회로」·「타임라인」·「패턴」은 음성이 읽는 이야기 글이라 두었다.
- 3장 개념영상 마지막 자막을 「태양과 그 둘레를 도는 행성 등을 태양계라고 해요.」로 다시 입혔다(`docs/concept-captions-20261118/stage-3.*`). 음성은 새로 만들지 않고 기존 `el-concept-3-4`를 문장이 끝나는 3.76초에서 잘라 `-v2`로 두었다(받아쓰기 일치, `docs/VOICE-PROVENANCE-20261224.json`). 쓰지 않게 된 모형 안내 음성은 배포에서 뺀다(`scripts/clean-build-metadata.mjs`).
- 점검 결과: 첫 화면부터 인증서까지 막히는 곳 없음. 성취기준 1·2장 [4과13-01], 3장 [4과13-02], 4·5장 [4과13-03]. 개념 이름과 정리 문장은 학생이 고른 뒤에만 나오고, 안내와 힌트는 방법만 말한다(4b 규칙은 두 번 틀린 뒤).
- 검증(개발 서버, 소리 끔): `npm test` 238/238, `npm run build` 통과, `verify-playthrough` 28건·오류 0, 달빛 길 전체, `verify-delivery-regressions` 12항목, `verify-education` 5항목(`QA_OUTPUT` 필요), 달 다시 관측 16건 통과. `verify-stage-fit` 40장면 × 6크기에서 남은 표시는 이미 아는 3b 장식 24건뿐. 글자 양 70화면 × 2크기: 조작 화면 80자 초과 0곳, 중복 0곳(5b 처음 화면은 측정용 기록에 5a 답이 비어 있어 못 재던 것이었고 이번에 26자로 쟀다). 어사이드(안드로이드 태블릿 에뮬레이션 1280×800·800×1280)로 2a 두 날만 담은 상태 → 잠긴 단추 → 다 담기 → 2b, 달 비교 창, 지도를 눌러 봤다.
- 남은 것: 세로 태블릿의 연구 키트 342자·인증서 160자·기록 창 153자(운영판 350·162·157자). 2a는 막대로 1~5일째와 15일째만 담아도 넘어가서 작아지는 쪽을 못 볼 수 있다. 실제 안드로이드 태블릿과 스피커 청취는 하지 않았다.
- 운영: 이 채팅은 배포하지 않았다(운영 배포는 조율 채팅 담당). 12-24 확인에서 운영에는 `81bd9f4f` 빌드가 올라가 있었다: 첫 화면·`index-CsPymDBE.js`·`index-MvUUkJV6.css`·`learning-awRYwG5s.js`·`learning-Ccw46VNL.css`가 그 커밋의 빌드와 해시가 같다. 쓰지 않는 음성 3개는 404다.
- **폰 크기 보완(`03aa806e` 다음 커밋, 스타일 두 줄)**: 이전 커밋 `9e4a39a5`를 따로 빌드해 같은 확인을 나란히 돌려 보니 이번 변경으로 작은 폰에서 나빠진 곳이 둘 있었다. ① 잠긴 단추의 2px 테두리가 740×360에서 손가락 닿는 높이를 44→42px로 줄였다 → 테두리 두께는 그대로 두고 안쪽 그림자로 같은 선을 그린다(`src/activity-design.css`). ② 3b에서 안내 글을 뺀 만큼 궤도판이 커져 360×740에서 8번 자리가 왼쪽 끝을 5px 넘었다(전에는 2px) → 자리 크기를 판 폭에도 맞춘다(`src/space-stages.css` `--slot`, 폭 360·390·412 모두 화면 안). 태블릿·PC 크기의 자리와 크기는 그대로다.
- 보완 뒤 검증(빌드 파일, 소리 끔): `npm test` 238/238, `npm run build`, `verify-playthrough` 흐름 28건, 달빛 길 7건, 달 다시 관측 16건, `verify-education`, `verify-delivery-regressions`, `verify-classroom`, `verify-quest`, `verify-record-safety`, `verify-map-sky` 통과·오류 0. `verify-stage-fit` 태블릿 6크기는 이미 아는 3b 장식 24건뿐, 폰 3크기는 이전 커밋과 비슷하다(360×740 36건, 이전 34건: 장식 막과 아래 4b). `verify-responsive` 44장면 × 7크기는 360×740 4b를 빼면 새로 생긴 표시가 없다. 조작 화면 글자는 최대 77자.
- **4b 되묻기 목소리(`81bd9f4f` 다음 커밋, 사용자 요청)**: 칸의 까닭으로 「밝게 보였어요」·「푸르거나 노랗게 보였어요」를 고르면 되묻는 글만 뜨고 목소리(`retry-light`)가 저절로 나오지 않던 것. `src/learning.js`의 `binreason-` 갈래가 `redraw()`로 목소리를 튼 직후 `ctx.onFeedback`을 한 번 더 불러 껐다(12-22 `46209d43`부터). 그 호출을 갈래 맨 앞으로 옮겨 앞 목소리를 먼저 거두게 했다. 그래서 같은 오답을 또 눌러도 처음부터 다시 나오고, 목소리가 나오는 중에 정답을 골라도 정답음이 묻히지 않는다. 나머지 되묻기 글(「칸에 놓을 때 본 가림판 실험을…」, 「빛이 어디서 올까요?」)은 처음부터 녹음이 없어 글만 나온다. 회귀 테스트 `tests/narration.test.js`.
  - 검증(빌드 파일, 소리 끔): `npm test` 239/239, `npm run build`, 4b 목소리 8가지 상황 × 태블릿 가로·세로(같은 확인이 `81bd9f4f` 빌드에서는 첫 단계부터 떨어진다), 대사 28줄, 흐름 28건, 달빛 길, 달 다시 관측, `verify-education`·`verify-delivery-regressions`·`verify-classroom`·`verify-quest`·`verify-record-safety`·`verify-map-sky` 통과·오류 0. 어사이드(안드로이드 태블릿 에뮬레이션 1280×800·800×1280, 목소리는 음소거로 재생)로도 눌러 봤다. 스타일과 화면 글은 바뀌지 않아 크기·글자 양은 다시 재지 않았다.
- 남은 문제(전부터 있던 것): 세로 폰 360×740의 4b는 천체 네 개가 칸보다 길어 칸 이름과 마지막 이름이 잘린다(`9e4a39a5`보다는 덜하다).
- **인증서 화면에 「닫기」(`b9f2c255`, 조율 채팅으로 온 사용자 요청)**: 「탐구 지도」 단추를 「닫기」로 바꾸고 「인증서 이미지 저장」·「인쇄 / PDF 저장」 옆으로 옮겼다(`src/application.js` `resultsView`). 하는 일은 그대로 탐구 지도로 가기라 같은 곳으로 가는 단추가 늘지 않는다. 인증서 단추를 말하는 안내 글·음성은 없어서 고친 글이 없다.
  - 닫아도 완료 기록은 그대로고, 지도 「중앙 코어 보기」 → 「내 인증서 보기」로 다시 연다. 인쇄 화면에는 단추가 하나도 안 나오고, 저장한 PNG는 고치기 전과 바이트까지 같다.
  - 확인(소리 끔): 어사이드(안드로이드 태블릿 에뮬레이션) 1280×800·800×1280·844×390에서 닫기 80×49px, 인쇄 174×49px, 잘림·가림 없음. 실제로 눌러 지도로 가고 인증서를 다시 여는 것까지 세 크기 모두 통과. `npm test` 240개, 처음부터 끝까지 플레이·달 다시 관측 등 확인 스크립트 통과. 배치 점검은 태블릿·PC 0건, 작은 폰 187건은 전부터 있던 그대로다.
  - 알아 둘 것: `verify-responsive.mjs`를 `QA_EXTRAS=1`로 돌리면 지도 `repair-complete` 장면(740×360·873×412)에서 1~2건이 나왔다 안 나왔다 한다. 고정 단추 밑 메달은 뜬 뒤 0.1~0.15초에 숨는데 그 사이에 재서 나는 헛경보로, `81bd9f4f` 빌드에서도 똑같다(고치지 않음).
- **인증서 제작 표기를 읽히는 자리로 옮김(12-25, 사용자 「옮겨 줘」)**: 「기획·제작: 옐샘 & ⓒ 아이스크림미디어」가 가운데 맨 아래라 틀 그림의 남색 별 장식에 묻혀 「샘 & ⓒ 아이」가 안 읽혔다. 글은 그대로 두고 자리만 오른쪽 「별빛 관측 연구소」 바로 아래로 올렸다(`src/certificate-handwriting.css`의 `.cert-credit`). PNG는 화면 자리를 그대로 읽어 그리므로 이 한 곳만 고치면 화면·PNG·인쇄가 같이 바뀐다.
  - 확인: 어사이드 1280×800·800×1280·844×390과 인쇄 화면에서 한 줄로 다 보이고 도장·발행처와 안 겹친다. 저장한 PNG를 고치기 전과 점 단위로 비교하니 달라진 곳은 옛 표기 자리와 새 표기 자리뿐이고, 인쇄 PDF는 1쪽 그대로다. `npm test` 240개, 처음부터 끝까지 플레이, 교실 크기, 개념 그림, 인증서 배치 21장면, 달 다시 관측 확인도 통과.
  - 가운데를 지키려고 글을 모두 위로 올리는 안은 그려 보니 그래도 별 장식에 걸려서 쓰지 않았다.
- **확인 스크립트 4개를 다시 끝까지 돌게 고침(`a2a128c1` 다음 커밋, 사용자 요청. 앱 코드는 바뀌지 않아 새로 배포할 것 없음)**. 멈추던 까닭:
  - `verify-responsive`: 12-22 `46209d43`이 `if` 줄만 지우고 `else`를 남겨 문법 오류로 시작하지 못했다. 헛경보 세 가지도 없앴다: 1px로 접어 둔 읽어 주기용 이름, 투명한 둘레까지 잰 별 그림, 두 겹으로 접힌 설정 항목. `QA_EXTRAS=1`의 보고서는 단추가 아니라 코어에 처음 들어가면 저절로 뜨는 창으로 본다.
  - `verify-narration`: 12-05부터 배경음은 GainNode로 보통의 0.8배까지만 줄이는데 `volume`이 1/4인지 쟀다. 이제 GainNode 값을 읽는다. 대사는 28줄이고, 서로 이어지지 않는 8묶음을 동시에 듣는다. 실패하면 묶음과 대사 이름이 나온다.
  - `verify-concept-art`: 따로 적어 둔 옛 기록에 4장 가림판 실험이 없었다. 공용 `completedState`를 쓰고, 5a 글·별 누르는 원·2b 접힌 「모형 조절」·실측 달 표면을 지금 화면에 맞췄다.
  - `verify-map-idle`: 그래픽 카드 없이 그리는 확인용 브라우저는 처음 움직일 때 0.7~1초 멈추는데 딱 0.7초만 쟀다(그래픽 카드를 켜면 0.15초라 앱 문제가 아니다). 첫 걸음이 그려진 때부터 센다.
  - 네 개 모두 `browser.close()`를 기다리지 않고 나간다. 크롬을 켜고 20초쯤 뒤에 뜨는 GoogleUpdater가 출력 통로를 물려받아 4분 넘게 쥐고 있으면 다 재고도 꺼지지 않는다. 다른 스크립트 12개(`shot-scenes`, `qa-theme-effects`·`qa-welcome-voice`, `verify-classroom`·`delivery-regressions`·`education`·`map-sky`·`moon-path`·`playthrough`·`quest`·`record-safety`·`stage-fit`)는 아직 기다리므로 끝에서 몇 분 멈춘 것처럼 보일 수 있다.
  - 걸리는 시간: 지도 8초, 개념 그림 26초(3크기), 대사 37초, 화면 배치 72초(40장면 × 7크기), 창 모음 42초(13장면 × 7크기). `tests/qa-scripts.test.js`가 `npm test` 때 확인 스크립트의 문법 오류를 잡는다. `npm test` 240/240.
  - 제대로 잡는지: `verify-narration`은 `81bd9f4f` 빌드에서 `retry-light`로 떨어지고, 나머지 셋은 일부러 망가뜨린 화면에서 떨어진다.
  - 남은 표시(전부터 있던 것): 태블릿·PC 네 크기는 0건. 작은 폰만 남았다: 740×360 146건(누르는 높이가 기준 44px보다 작은 37~43px), 360×740 37건(3a 행성 이름에 겹친 체크 표시와 잘린 모형 글, 4b 칸 이름), 873×412 4건(3b 위쪽 탭 42px).

## 2026-12-22 소리 겹침·한 화면 정보 과부하·태블릿 글자 양 점검 — 커밋·푸시(운영 반영은 조율 채팅)

- 소리(음소거 헤드리스 감시 `.tmp/overload-20261222/sound.mjs`, 7개 흐름: 2a 흐린 날·힌트 3단계·힌트 연타·오답/정답·날짜 담기 / 인증서→달 다시 관측→인증서 / 1장 보상 창→연구소 변화→개념영상→닫기 / 첫 화면→인트로 영상 / 지도 / 2b 모형 안내 듣는 중 힌트 / 4a 힌트). 대사 위 대사·배경음 두 곡·영상+배경음은 0건(고치기 전에도 0).
  - 고침 1: 흐린 날 맞는 문장(「관측 못함으로 적어요」)을 고르면 정답 차임과 담기 소리가 같은 순간에 나서 담기 소리가 차임을 바로 끊었다(합성 효과음은 한 번에 하나). 이제 정답 차임만 난다(`src/learning.js` `writeCloudy(day, chimed)`).
  - 고침 2: 보상 창에서 개념영상을 보고 「완료 화면으로」 돌아오면 이미 들은 보상 대사(`reward-N`)가 처음부터 다시 나왔다. 돌아올 때는 틀지 않는다(「다시 듣기」 단추는 남음, `src/application.js` `reward-video-`).
  - earshot(`measure`·`timeline`, 실제 겹치는 순간을 코드 크기 값 그대로 ffmpeg 합성 `.tmp/overload-20261222/mix.sh`): 힌트 대사 −13.2 LUFS vs 활동 화면 대사 중 배경음 −21.3 → 8.1 LU 차(기준 8~10), 개념영상 자막 음성 −13.2 vs 줄인 영상 소리 −21.6 → 8.4 LU, 합친 뒤 피크 −0.3~−0.8 dBTP·잘린 표본 0. 새 음성 4줄 −12.9~−13.3 LUFS·피크 −1.9 dBTP(기존 대사 −13.3~−13.9와 같은 범위). 합성 효과음(클릭·정답·오답) −36.5~−41 LUFS로 대사보다 23 LU 이상 작고 대사 중에는 나지 않는다.
- 글자 양(공용 `text-audit.mjs`, `.tmp/overload-20261222/text.mjs`, 1280×800·800×1280, 79개 화면 상태): 조작 화면 80자 초과 13곳 → 0곳, 같은 뜻 안내 중복 1곳 → 0곳.
  - 2·4장의 모형 안내(「우리나라에서 본 달의 모습이에요…」, 「학습 모형 · 실제 별은…」)는 처음 볼 때만 펼쳐 두고, 한 번 적거나 가려 본 뒤에는 「▶ 학습 모형」으로 접는다. 누르면 그 자리에 펼쳐지고 2장은 「듣기」도 함께 나온다(`src/ui.js` `foldNote`, `src/moon-stages.js`, `src/space-stages.js`, `src/activity-design.css`). 음성 글은 바꾸지 않았다.
  - 흐린 날 질문 머리글 「구름이 달을 가렸어요.」는 바로 위 「구름에 가려 안 보여요」와 같은 뜻이라 화면에서 뺐다(읽어 주는 이름으로만 남김, `src/reflection-chips.js` `quiet`).
  - 4a 예상 상자의 「가림판으로 태양빛을 막으면 금성은?」(제목과 같은 질문) 삭제, 결론이 나오면 「가려 본 천체 8/8」 숨김. 4b 근거 상자의 「별 칸의 천체들은 왜…?」를 지우고 제목이 어느 칸인지 말한다(`src/progression.js`).
  - 최종 관측 보고서: 다섯 줄마다 붙던 글 「확인」을 ✓ 그림으로(읽어 주는 이름 「확인」), 기록 요약(「관측사진 2장 · 표면 비교 2개」 등)은 펼친 칸 안으로(`src/quest.css` `.report-fact`).
  - 전→후(1280×800): 4a 결론 109→77, 2a 흐린 날 오답 103→68, 2a 마친 화면(관측 못함 두 칸) 99→73, 2b 오답 99→73, 2a 마친 화면 82→56, 보고서 162→101(세로 166→101).
- 검증: `npm test` 232/232(새 `tests/text-load-20261222.test.js`), `npm run build` 통과, 흐름 `.tmp/moon-again-20261222/flow.mjs` 16건 통과, `verify-playthrough` 통과, `verify-stage-fit` 2a·2b·4a·4b 6개 크기 96장면 이슈 0(첫 수정 때 접힌 안내의 터치 확장 `::after`가 4a 실험 칸 아래로 6px 넘쳤던 것을 아래쪽 확장 없애서 고침). 어사이드(개발 서버, 안드로이드 태블릿 에뮬레이션 1280×800·800×1280, 소리 끔)로 2a·4a·4b·보고서를 눌러 봤고, 4a 안내를 펼치면 가로 12px 넘치던 것을 잡아 펼친 뒤에는 확장을 끄게 고쳤다(앱 미리보기 창에서 두 크기 넘침 0 재확인). 운영 주소 어사이드 확인(커밋 `7988b8d5` 빌드): 흐린 날 힌트 3단계 음성 연결·관측 못함 저장·음성 4개 200·달 다시 관측 → 「인증서로 돌아가기」 통과. `verify-delivery-regressions`는 2b 모형 안내가 접혀 있으니 펼친 뒤 글을 확인하게 한 줄 고쳤다.
- 남은 것: 세로 인증서 화면 162자(가로 145자) — 인쇄되는 인증서 문서 글이라 그대로 둠. 5b 처음 화면은 측정 스크립트가 화면을 못 열어(선택자 대기 초과) 글자 수를 못 쟀다(12-12 점검 때와 같음, 고친 화면 아님). 실제 안드로이드 태블릿·실제 스피커 청취는 하지 않았다.

## 2026-12-22 달 다시 관측·흐린 날 「관측 못함」·태블릿 입력 점검 — 완료, 운영 반영

- 인증서에 「달 다시 관측」 단추(`src/application.js` `moon-again`). 2a로 들어가며 다음 단추가 「인증서로 돌아가기」가 된다(`src/progression.js` `stageNext`, `learningUI.moonAgain`). 처음 완성한 기록(`evidence[2]`)은 그대로 두고, 더 살펴본 날은 지금 기록(`drafts.phases`)에만 더해져 기록 창에 「다시 관측한 날」로 따로 보인다.
- 흐린 날(13·27일째, `src/discovery-route.js` `cloudyDays`)은 구름이 달을 가리고 달 그림이 담기지 않는다. 처음 만난 흐린 날에는 「어떻게 적을까요?」(지어 그리기 / 관측 못함 / 달이 없어졌다)를 묻고, 「관측 못함」을 고르면 `drafts.phases.cloudy`에 적힌다. 그다음부터는 「관측 못함 기록」 단추로 바로 적는다. 13일째는 날짜 길에 끼어(3·7·10·13☁·17·21·25) 새 저장은 꼭 지난다. 저장 키·완료 조건(`firstReady`·`stageReady`)은 그대로이고, 이미 2a를 지난 옛 저장에는 다시 묻지 않는다(`cloudPending`). 그날을 달 그림으로 담아 둔 옛 기록은 달 그림으로 남는다.
- 날짜가 다른 달 그림 비교는 기존 「+1 두 날 비교」를 그대로 쓰고, 다시 관측 화면에서 흐린 날 다음 차례로 안내한다.
- 위상이 바뀌는 원인은 묻지 않는다(회귀 테스트 `tests/moon-reobserve-20261222.test.js`). 4장(스스로 빛을 내는지)·5장(북극성 주변)은 내용을 바꾸지 않았다.
- 태블릿 입력: 1a 망원경은 달을 한 번 누르면 누른 곳이 가운데로 온다(끌기 대체). 창이 열린 채 뒤로 가기를 누르면 창만 닫힌다(전에는 창이 닫히면서 앞 화면으로도 갔다, `popstate`).
- 연타: 문장을 맞게 고른 직후 0.4초는 도구 칸이 눌리지 않는다(`learningUI.tapGuard`, `src/learning.js`). 고르기 단추 자리에 새로 나온 날짜 단추가 두 번째 누름을 받아 「날짜 차례대로」 안내와 2.5초 쉼이 뜨던 것을 막는다.
- 세로 태블릿 4a: 예상 고르기 칸에서 질문이 단추 아래로 밀리고 잘리던 것을 고쳤다. 실험 그림이 도구 칸 안에 있던 때의 2단 격자 규칙(`src/space-stages.css`, 11-09)이 남아 있던 것이 원인이라 그 규칙을 지웠다(가로와 같은 배치).
- 3b `verify-stage-fit`의 「scroll-required 가로 13~33px」는 궤도판 뒤 밤하늘 막(`orbit-board::before`, 일부러 밖으로 넘치게 한 장식)이라 단추·글자 잘림이 아니다. 고치지 않았다.
- 새 그림 0장(구름은 CSS). 새 음성 4줄(루미, ElevenLabs `eleven_v4`, 같은 voiceId, `[friendly]`): `task-s2a-cloud`·`hint-s2a-cloud`·`hint-s2a-cloud-2`(흐린 날 힌트 창 세 단계), `task-s2a-again`(달 다시 관측 힌트 창 첫 줄). 받아쓰기 1.0·1.0·1.0·1.0(`task-s2a-cloud`는 첫 녹음 0.963이라 한 번 다시 만듦), -16.3~-16.5 LUFS. 기록 `docs/VOICE-FILL-20261118.json`. 화면의 다른 새 글(질문 제목·고르기 문장·오답 안내·알림)은 2a의 기존 글과 같이 음성이 없다.
- 검증(로컬 개발 서버, 크롬 헤드리스 + 안드로이드 태블릿 터치 에뮬레이션, 소리 끔): `npm test` 227/227, `npm run build` 통과. 흐름 확인 `.tmp/moon-again-20261222/flow.mjs` 8건 통과(1280×800·800×1280: 새 저장 2a, 인증서 → 달 다시 관측 → 인증서, 옛 저장 2건, 1a 누르기) — 세 번 연타, 창 연 채 뒤로 가기, 단추 잘림 0. `verify-stage-fit` 40장면 × 6크기(1280×800·800×1280·1024×768·768×1024·1024×600·600×1024) 중 남은 표시는 위 3b 장식 24건뿐. `verify-playthrough`(13일째 흐린 날 포함) 오류 0.
- 글자 수(공용 `text-audit.mjs`, 1280×800): 2a 흐린 날 질문 79자(운영 같은 순간 73자), 인증서 145자 그대로. 2a를 마친 화면은 운영 82~84자에서 관측 못함 칸 하나마다 8자씩 늘어 92자(두 칸 99자) — 조작 화면 80자 기준을 넘는다. 기록 띠의 「13일째 관측 못함」 글자를 남기려고 줄이지 않았다.
- 운영: 커밋 `0f96d3cc`·`7988b8d5`, `deploy.sh 13 "13 nightsky" worker-own night-sky-explorer`(차로 `pc-deploy-1`) → Worker `fc481cc1-c08f-4979-8fc4-9d34e348753d`. 운영 주소 200, `cmp.sh` index·`index-BTd21NHi.js`·`learning-CsCG3JR_.css` MATCH, js·css·index 11/11 일치, 새 음성 4개 `voicecheck.py` 4/4 일치(200 `audio/mpeg`). 배포 전 화면 확인은 어사이드(REPL, 1280×800 태블릿 에뮬레이션, 소리 끔)로 개발 서버에서: 흐린 날 질문, 힌트 세 단계마다 맞는 음성 단추, 관측 못함 기록, 인증서 → 달 다시 관측 힌트.
- 미검증: 실제 안드로이드 태블릿(크롬·어사이드 에뮬레이션만 함). 운영 주소에서 직접 눌러 보는 확인은 브라우저 차로 대기로 기록 시점에 끝나지 않았다(운영 파일은 빌드와 해시가 같다). `verify-education`·`verify-narration`은 이번에 돌리지 않았다. 어사이드 CLI 새 버전(2.26.1220) 안내가 떴지만 올리지 않았다.
## 2026-12-22 4차 루프(4b 빛 표식) — 완료

- 칸 근거를 맞히면 별·행성 표식(`generated/sort-bin-*.webp`, GPT 이미지 새 그림 1장)이 나타남. 점수 94→95. 근거 `docs/ROUND2-150-20261222.md` 6절.

## 2026-12-22 3차 루프(달빛 길 필수·코어 짝 맞추기 삭제·3b 겹침) — 완료

- 2b 예상·비교를 마치면 다음 단추가 「달빛 길 달리기」(`src/progression.js` `getStageAction`, 기존 `bonus.path` 사용, 2장 기록이 있는 옛 저장은 제외). 코어는 보고서 뒤 채널 자동 연결(`src/application.js` `coreView`). 3b 궤도판 뒤 밤하늘 막(`src/space-stages.css`). 새 음성 3줄. 점수 90→94. 근거 `docs/ROUND2-150-20261222.md` 5절.

## 2026-12-22 2차 150점 개편(직접 조작·반복 삭제) — 완료

- 4b를 분류판으로 바꿈(끌어 놓기 8번 + 칸 근거 2번, 틀린 칸은 튕김, 가림판 애니메이션·연속 맞힘, `src/space-stages.js`·`src/learning.js`·`src/learning-flow.js` `sortBody`/`reasonBin`). 5a 북극성은 손잡이 끌어 늘이기 + 작은곰자리 방해 별 4개(`src/drawing.js` `polarisNeighbors`, Yildun은 국자 선 위 같은 거리라 뺌). 코어 다이얼 안에 실제 북쪽 하늘을 그려 바늘을 북극성에 맞춤(`src/application.js`, 목표 180° 그대로). 3a 기록 전 지점 설명 숨김(`src/planet.js`), 1a 사진 1장 저장 새로고침 덮어쓰기 수정, 915×412 별 누름 겹침 수정.
- 새 음성 3줄(루미 5a 북극성), 새 그림 0장. 점수 83→90(흥미 16). 근거 `docs/ROUND2-150-20261222.md`. 검증 스크립트 4개를 새 4b·북극성 흐름으로 갱신. `verify-narration.mjs` welcome 배경음 줄이기 실패는 운영에서도 똑같은 기존 문제.

## 2026-12-21 태블릿 실플레이 검증 → 150점 1차 개선 — 완료

- 운영 주소를 크롬 태블릿 터치(1024×768·1180×820, `hasTouch`·`isMobile`, `--mute-audio`)로 첫 화면부터 인증서까지 직접 플레이하고 오답도 넣어 봤다(도구·스크린숏 `.tmp/play-20261221/`). 수정 전 78/100(성취기준 20·흥미 14·디자인 13·기능 12·로직 연결 11·조작감 8).
- 고친 것: 1a 배율 막대를 끝(2.8~3×)까지 끌면 이유 없이 「사진 담기」가 막히던 것(`src/state.js` `photoReady` 상한 3), 5a 북극성을 찾으면 국자 끝 두 별에서 다섯 칸 눈금을 다 그려 「약 5배」를 확인(`src/drawing.js`), 두 별보다 북극성을 먼저 누르면 맞는 안내(`src/learning.js`), 5a 안내문이 1024×768에서 지도 버튼과 겹치던 것 짧게(`src/progression.js`), 2b 질문에 비교 대상 넣기(「관측 자료의 밝은 부분은 내 예상보다?」 `src/reflection-chips.js`), 4a 결론에 「내 예상대로/내 예상과 달리 행성은 가리면 어두워졌어요」(`src/space-stages.js`), 2a 문장 세 개를 한 줄씩 쌓기(`src/activity-design.css`), 3a 회전 안내 「↔ ↕ 돌려 봐요」·「옆으로, 위아래로 돌려…」(지구 남쪽 구름은 위아래로 돌려야 보임). 음성 줄은 바꾸지 않았다.
- 남은 150점 계획(이번에 안 함): 4b 여덟 천체 같은 두 번 누르기 반복 줄이기, 3a 지점 설명이 특징 답을 미리 알려 주는 것, 5a 북극성이 가운데 혼자라 방법 없이도 찾는 것(주변 방해 별), 코어 보정 링을 북극성·북쪽과 잇기, 1a 새로고침 뒤 「전체 모습」 사진을 덮어쓰는 것, 915×412에서 메라크·두베 터치 겹침, 3b 행성이 오른쪽 배경 그림(혼천의) 위에 겹침.

## 2026-12-12 T1 글 양 2차(마친 뒤 2a·3b·4a) — 완료, T1 PASS

- 마친 뒤 제목을 짧게(`src/progression.js`: 2a 「달은 매일 달라요.」, 3b 「수성이 가장 가깝고 해왕성이 가장 멀어요.」, 4a 「가리면 별만 계속 빛나요.」), 3b 다 맞힌 안내 「모두 연결했어!」(`src/learning-flow.js`), 2a 날짜 막대 이름·값 줄 숨김(`src/moon-stages.css`, aria 그대로). 음성 줄은 그대로.
- 운영: 커밋 `b6b91b69`·`b9530377`, Worker `ae5ea3db-a542-4eaa-ab94-6495ecc09b79`, 11/11 MATCH. 2a 94→76(날짜 옮겨도 최대 80)·3b 90→66·4a 86→75자. 120/120. 남은 것: 4a 처음 화면 768×1024 세로 「실험 조작」 20px 넘침(전부터 있던 것), 2b 틀린 순간 92·보고서 151(판정 밖). 근거 `docs/SCORE-120-20261211.md` 7절.

## 2026-12-12 T1 글 양(2b·인증서) — 완료

- 2b는 고른 뒤에도 문장 단추를 그대로 두고 고른 단추만 표시한다(결과 칸·「다시 비교하기」 없음, `src/moon-stages.js`). 마친 뒤 제목·고르기 지시·「모형 조절」 짧게(`src/progression.js`). 인증서는 칸·구조 그대로 글만 줄였다(`src/application.js` `results`, `src/quest.js` `inquiryStyles`).
- 운영: 커밋 `dcf796ad`, Worker `411d69d7-c458-4294-80e7-dab2191f98f2`, 11/11 MATCH. 2b 110→79자, 인증서 216→145자. 남은 조작 화면 80자 초과: 마친 뒤 2a 94·3b 90·4a 86자. 근거 `docs/SCORE-120-20261211.md` 6절.

## 2026-12-11 개념영상 5편 스테이지 흐름 맞춤 — 완료

- 다섯 편을 지금 활동 흐름에 맞춰 다시 만들었다: 1편 × 표기, 2편 날짜 칸 「?」를 차례대로 채움, 3편 특징(3a) → 궤도판(3b), 4편 가림판 실험(가리면 어두움 / 가려도 빛남 → 「스스로 빛을 내면 별이에요」), 5편 국자 끝 두 별 → 다섯 칸 → 북극성, 내 선(청록 실선)·기준선(노란 점선). 결론 아래 글 꼬리표 대신 활동 되짚기 그림. 판정 표·장면·검증은 [docs/reviews/CONCEPT-FIT-20261211.md](docs/reviews/CONCEPT-FIT-20261211.md).
- 대사 4줄 새로(`el-concept-{4-2,4-4,5-2,5-3}-v2.mp3`, 출처 `docs/VOICE-PROVENANCE-20261211.json`), 3편 두 줄은 파일 맞바꿈. 대사 글을 바꾸면 `src/voice-lines.js`·`src/concepts.js`·`docs/concept-captions-20261118/stage-N.json`을 같이 바꾸고 `burn.py`로 자막을 다시 입힌다(원본은 `_scratch/caption-motion-20261118/concepts/13/src/`).
- 검증: `npm test` 210개(커밋만 꺼내 206개) 통과, 빌드 통과, 헤드리스 `--mute-audio` 앱 안 다섯 편 readyState 4·16.01초·장면 버튼 4개·대사 파일·콘솔 오류 0.
- 운영: 커밋 `81fb4904`, `deploy.sh 13 "13 nightsky" worker-own night-sky-explorer` → Worker `95fa0143-913a-4798-88d9-61b46b294378`. 운영 주소에서 `stage-{1..5}.{mp4,webm,webp}`·새 대사 4개 SHA-256 = 저장소 = 빌드, `stage-4.mp4`·`stage-5.webm` Range 206, `cmp.sh` index·`index-BXnqvFhE.js` MATCH.

## 2026-12-11 좌측 상단 지도 버튼 — 완료

- 좌측 상단을 홈 → 이전 → 탐구 지도(`icon('map')`, `aria-label="탐구 지도"`) 순서로 맞췄다. 시작 화면엔 묶음이 없고 지도 화면엔 홈·이전만 있다. 지도 버튼은 본문 「탐구 지도」 버튼과 같은 `map` 동작(`go('map')`)을 부른다. `src/application.js` `controls()`, 커밋 `9c83f728`. 공통 지침 `../_shared/NAV-BUTTONS-20261211.md`.
- 검증: `npm test` 206개 통과, 빌드 통과. 어사이드로 1280×720·1024×768·844×390에서 지도·2a·인증서 화면의 버튼 순서·겹침 0, 홈·이전·지도 이동을 확인했다(`_scratch/nav-buttons-20261211/13/`).
- 운영: `deploy.sh 13nav "13 nightsky" worker-own night-sky-explorer` → Worker `7dfec158-84d2-4240-87ac-4dae5eee5e45`, `cmp.sh` index·`index-DCk5E1vq.js` MATCH, 운영 주소 2a에서 세 버튼과 지도 이동 확인.

## 2026-12-07 태블릿 직접 플레이 다듬기 — 완료

1024×768에서 학생으로 끝까지 해 보고 고친 8가지(보상 창 겹침, 남는 안내 띠, 4a 미리 말하는 결과·잘린 글, 5a 작은 별, 2a 작은 달, 첫 줄 정답, 3b 작은 행성). 그대로 둔 것과 검증은 [docs/ACTIVITY-POLISH-20261201.md](docs/ACTIVITY-POLISH-20261201.md) 9절.

## 2026-12-02 세부 활동 마무리 — 완료

어긋난 루미 대사 4줄 다시 녹음, 폰 가로 4a·5a 배치, 3a 둥근 구름, 1a 키보드 초점, 낡은 `verify-narration` 갱신. 고치지 않은 것과 이유는 [docs/ACTIVITY-POLISH-20261201.md](docs/ACTIVITY-POLISH-20261201.md) 8절.

## 2026-12-01 세부 활동 고도화 — 완료

운영 반영: 앱 커밋 `6061b0cd`, Worker `fd07a010-691e-4266-8779-73c47a7334bd`, `cmp.sh` index·JS·CSS·새 에셋 MATCH. `npm test` 190개, 플레이스루 24항목, 화면 맞춤 111장면 0건, 운영 주소 재조작 통과. 범위 점검 보고서 [docs/reviews/RELEASE-REVIEW-20261201.md](docs/reviews/RELEASE-REVIEW-20261201.md).

지도에서 들어간 뒤의 열 개 활동을 「직접 해 보고 알게 되는」 흐름으로 고쳤다. 점검 표·고친 것·새 에셋·검증 결과는 [docs/ACTIVITY-POLISH-20261201.md](docs/ACTIVITY-POLISH-20261201.md)에 있다. 공통 지침은 `../_shared/ACTIVITY-POLISH-2NDSEM-20261201.md`.

- 가장 크게 바뀐 곳: **4a 별·행성 비교**(가림판으로 태양빛을 가린 채 여덟 천체를 하나씩 놓아 보는 실험, `space-stages.js` `lightExperiment` · `light-trial.js` `lightObservation`), **5a**(별 무리의 놓인 모양 문장 `shapeChoices`, 이름표 없는 북극성 찾기), **1b**(고른 두 곳의 그림 밝기로 판정, `src/moon-brightness.js`는 `node scripts/build-moon-brightness.mjs`로 다시 만든다).
- 새 저장 값은 `drafts.pattern.shapes` 하나다(없는 옛 저장은 그대로 열림). 선택 묶기의 `ice` 무리는 `gas`로 옮겨 읽는다. 저장 키·완료 조건(`firstReady`·`stageReady`)은 그대로다.
- 틀린 횟수는 `learningUI.misses`에 장면 안에서만 센다(저장 안 함). 1번째 다시 볼 곳 → 2번째 비교 단서 → 3번째 절반 함께 풀기.
- 음성이 붙은 대사의 글을 바꾸면 `src/voice-lines.js`의 글과 파일을 같이 바꾸고 `docs/VOICE-PROVENANCE-20261201.json`처럼 출처 기록을 남긴다(`tests/narration.test.js`가 글·파일·SHA를 대조).
- 검증 도구: `.tmp/activity-polish-20261201/`의 `tour.mjs`(한 바퀴 캡처, 일부러 틀리는 길 포함), `saves.mjs`(저장 3상태·재입장·연타·새 에셋 응답), `run-all.sh`(기존 `scripts/verify-*.mjs` 묶음). Git에는 없다.

## 2026-11-22 첫 화면 우당탕 양식 — 완료

- 첫 화면은 가운데 위 로고 + 아래 가운데 「시작하기/새로 시작」「이어 하기」만 남겼다(`src/application.js` `home()`, 스타일 `src/design-refresh.css` 끝 `.home-title`). 「새로 시작」은 확인창(취소 / 기록 지우고 시작) 뒤 `resetRecords()`로 지우고 처음 흐름, 「이어 하기」는 예전 시작 버튼 경로(저장된 곳). 별명 입력 칸은 없앴고, 인증서 「연구원 별명」 줄은 예전에 저장된 별명이 있을 때만 보인다. 안내 음성은 설정 「안내 목소리 듣기」 한 줄(`src/welcome-voice.js`). 커밋 `2f0f378`, Worker `0d2d29c7-f50e-4abe-aed2-69bc77ff4398`, cmp MATCH, `npm test` 170개 통과. 확인 도구 `.tmp/ss13/check.mjs`. `scripts/qa-welcome-voice.mjs`는 옛 첫 화면 기준이라 지금은 맞지 않는다.

## 2026-11-20 인증서 인쇄: 통계 칸 글자 — 완료

- 증상: 「인증서 출력」으로 인쇄하면 통계 칸 네 개(탐구·관측 기록·연구소 복구·탐구 스타일)의 제목·값이 어두운 칸에 묻혔다. 실제 PDF(A4 가로, 배경 그래픽 켬·끔 둘 다)에서 글자 `#263b54` / 칸 `#1f4258`, 대비 1.08:1.
- 원인: `src/styles.css`의 옛 인쇄 규칙 `.certificate * { color: #263b54 !important }`가 새 인증서(`.certificate.cert-v2`)의 칸 글자까지 덮었다. 칸 바탕은 `print-color-adjust: exact`라 배경 그래픽을 꺼도 그대로 인쇄된다.
- 수정: `src/quest.css`의 `@media print` 안에서 칸 제목·값만 화면과 같은 색으로 되돌렸다(커밋 `5ffaae4`). 인쇄에서 제목 6.94:1, 값 9.85:1. 화면 매체는 1280×800·1024×768·1920×1080에서 위치·색이 수정 전과 같다.
- 운영 반영: Worker `91c029f2-8069-43e3-8510-466a6a8be5db`(`deploy.sh 13 "13 nightsky" worker-own night-sky-explorer`), `assets/index-DkthKCB1.css`·index 빌드=운영 SHA-256 MATCH, 운영 주소에서 인쇄 매체·PDF 다시 확인, 콘솔 오류 0. `npm test` 159개 통과. 확인 도구·PDF·스크린숏은 `.tmp/existing-fix-20261120/`.
- 고치지 않고 본 것: 인쇄 PDF에서 인증서가 A4 가로 폭의 약 75%만 차지하고 왼쪽에 붙는다(수정 전부터 같음).

## 2026-11-20 제작·저작권 표기 — 완료

- 표기 문구는 `기획·제작: 옐샘 & ⓒ 아이스크림미디어` 하나다(`src/settingsContent.js`의 `appInfo.credit`, 커밋 `fd1f1a0`). 설정의 앱 정보 줄·저작권 줄과 인증서 아래 줄이 이 값을 쓴다.
- 홈 화면 오른쪽 아래에 같은 문구를 작게 넣었다(`src/application.js` `home()`의 `.home-credit`, 스타일은 `src/design-refresh.css`). 글자 크기 10~13px(1280×800에서 11.52px), 누를 수 없고, 대화 창이 열리거나 다른 화면으로 가면 보이지 않는다.
- 운영 반영: 커밋 `1580145` → Worker `770cf321-9786-4922-9737-baf75faf752c`(`_scratch/deploy-20261118/deploy.sh 13 "13 nightsky" worker-own night-sky-explorer`). `assets/index-B8LF3Ywl.js`·index 빌드=운영 SHA-256 MATCH. 운영 주소에서 1280×800·1024×768·1920×1080·844×390 모두 문구 표시·버튼과 겹침 0·콘솔 오류 0, 인증서 아래 줄은 넘침 없이 둘째 줄 가운데에 놓인다. `npm test` 159개 통과. 확인 도구와 스크린숏은 `.tmp/credit-line-20261120/`.

## 2026-11-18 성취 카드(지도 악당 격퇴 보상) — 완료

지도 악당(별빛 가림이)을 세 번 맞혀 물리치면 성취 카드가 화면 가운데로 돌며 나타나고, 「카드 보관함에 넣기」를 누르면 지도 오른쪽 위 소리 버튼 앞 5칸으로 들어간다. 5장을 모으면 「컬렉션 완성!」, 칸을 누르면 보관함이 열린다. 공통 지침은 `../_shared/reward-cards/INTEGRATION.md`.

- **파일**: 공통 모듈 `src/reward-cards.js`·`src/reward-cards.css`(`../_shared/reward-cards` 복사본, 고치지 않는다), 이 프로젝트의 연결 `src/map-reward-cards.js`(카드 이름·보유 계산·띄우는 시점), 지도 묶음에 싣는 `src/map-screen.js`, 호출부 `src/world.js`(`onMapHits`, `blocked`, inert 대기)·`src/application.js`(`controls()`의 칸, `awardRewardCards`), 소리 `src/sound.js`(`mapCues`의 `card…` 5개, `stopCues`), 좁은 폰 헤더 `src/responsive.css`, 테스트 `tests/map-reward-cards.test.js`.
- **저장**: 새 필드 없음. `mapHits[id] === 3`에서 보유를 계산한다(id는 장 번호 `'1'`~`'5'`).
- **순서**: 카드는 악당의 퇴장(0.76초)과 퇴장 대사 음성이 끝난 뒤에 뜬다(목소리 중에는 효과음이 나지 않기 때문, 최대 8초 대기). 그 사이 지도를 떠나면 연출 없이 칸만 채워진다. 카드가 열린 동안 `#app`이 inert라 지도·악당·이동이 멈춘다. 다섯 악당 피날레는 기존 발동 조건 그대로이고(새 경로 없음), 마지막 카드가 기다리는 동안에는 `rewardCardDue()`가 악당 모듈의 `blocked()`를 참으로 만들어 카드를 닫은 뒤에 열린다. 마지막 악당의 격퇴 차임은 카드 완성 징글이 대신하고, 피날레 창이 열리면 징글을 끊는다.
- **확인한 것**: `npm test` 144개 통과, `npm run build` 통과. 빌드본을 시스템 Chrome(헤드리스, 1280×800)으로 열어 1·2타 저장, 접촉 반응, 3타 뒤 카드 → 칸 채움 → 새로고침 뒤 유지·재등장 없음, 카드가 열린 동안 방향키·WASD·포인터로 지도가 움직이지 않음, 5/5 축하 뒤에만 피날레, 마지막 3타 직후 설정창을 열었다 닫아도 카드가 먼저, 1024×768 헤더 한 줄, 폰 세로(360·390)에서 칸이 둘째 줄로 내려감, 동작 줄이기, 콘솔 오류 없음을 확인했다. 스크린샷·스크립트는 `.tmp/reward-cards/`(Git 미포함).
- **운영 배포(2026-11-18)**: 커밋 `0b92ae6`(`main` 푸시됨), Cloudflare Worker `night-sky-explorer` 버전 `078697f5-654f-4665-ac8f-bc907be8b85c`. 운영 주소 https://night-sky-explorer.yelsam.workers.dev/ 에서 `assets/reward-cards/card-5-5.webp`(`829ee639…`)·`thumb-1-1.webp`·`assets/audio/sfx/victory-jingle-01.mp3`(`0c28c5d2…`)·`assets/index-DSSIsDuf.js`(`670045fd…`)·`assets/map-screen-CIn5L5Tl.js`(`f16be135…`)의 SHA-256이 배포 빌드와 같았고, 운영 주소에서도 3타 → 카드 → 칸 → 새로고침 유지와 「마지막 3타 직후 설정창」 순서를 헤드리스 Chrome으로 다시 통과했다.
- **확인하지 못한 것**: 실제 기기에서 소리를 귀로 듣는 확인(헤드리스에서는 어떤 효과음 파일이 재생됐는지만 확인했다), 실제 태블릿 터치.
- **공통 모듈에서 본 것(고치지 않음)**: 보관함에서 카드를 크게 본 뒤 Esc로 닫으면 포커스가 보관함 밖으로 나가, Esc를 한 번 더 눌러도 보관함이 닫히지 않는다(✕ 버튼이나 바깥 누르기는 된다).

## 2026-11-17 선택 보너스 「달빛 길 따라가기」(3D 달리기) — 완료

**2차(그림 고도화)까지 끝나 운영에 있다.** 커밋 `bd1736d`, Worker 버전 `29ec50ce-e455-408d-a67c-c2291507340e`. 그림 9장 적용, 시작 카드는 16:9 그림 전체 표시, 첫 시작 카드 그림은 하늘에 별이 있어 다시 만들었다. `npm test` 137개·`npm run build`·`verify-quest.mjs`·`verify-moon-path.mjs`(빌드 미리보기와 운영 주소) 통과, 운영 파일 해시가 로컬 빌드와 같다. 이 프로젝트의 내장 임시 원본은 남아 있지 않다. 자세한 결과는 [계획 문서](docs/RUN-STAGE-3D-PLAN-20261117.md) 끝 「구현 결과」에 있다. 남은 것은 실물 태블릿 성능·학생 사용 확인뿐이다. 아래는 2차 시작 전 인계 내용(기록용)이다.

새 세션이 이어서 할 일은 **그림 고도화 2차를 마무리해 커밋·배포하고 「구현 결과」를 기록하는 것**이다. 1차 버전은 이미 운영에 있다. 계획과 확정 내용은 [달리기 스테이지 문서](docs/RUN-STAGE-3D-PLAN-20261117.md), 공통 순서는 `../_shared/RUN-STAGE-3D-IMPLEMENT-GUIDE-20261117.md`에 있다.

### 완료한 작업

- 세 번째 선택 보너스 「달빛 길 따라가기」를 넣었다. 루미가 밤 언덕길을 달리며 3→7→10→17→21→25일째 달이 걸린 문을 차례로 지난다. 문의 달은 `phase()`·`moonSVG()`로 그리고, 판정은 `judgeDoor()`(`src/moon-path.js`)만 한다.
- 완료는 `state.bonus.path = "done"`으로 남는다. 저장 키(`starlight-lab:v1`)와 미션 완료 조건은 그대로다. `path` 키가 없는 옛 저장도 열린다.
- WebGL이 안 되는 기기, 동작 줄이기 설정, 같은 문에서 세 번 막힌 경우에는 같은 규칙의 달 카드 고르기로 진행한다.
- **1차 배포 완료**: 커밋 `6926e6b`(`main` 푸시됨), Cloudflare Worker `night-sky-explorer` 버전 `d6bb8ba9-5637-4130-bc08-29cfae577f50`. 운영 주소에서 `scripts/verify-moon-path.mjs` 다섯 항목이 통과했고 `index-DLWffUZC.js`·`moon-run-stage-DWidAswG.js`의 해시가 로컬 빌드와 같았다.
- 화면 점검에서 고친 것(1차 커밋에 들어 있음): 도착 화면 달이 모두 보름달로 보이던 문제(SVG id 중복), 점프가 디딤돌을 넘어가던 문제(공중 최고 속도 고정, 점프 거리 2.5m), 지나온 문이 루미를 가리던 문제(문 전체 투명 처리), 다음 문의 달이 미리 겹쳐 보이던 문제, 개울 위 그림자, 폰 가로 화면 배치.

### 지금 작업 트리에 있는 것 (커밋 전)

사용자 요청(2026-11-17): "GPT 이미지 생성을 연결해 구현한 화면을 고도화, 배경을 아기자기하고 예쁘게, 겹치거나 잘리거나 물리적으로 이상한 곳 확인·수정."

| 파일 | 상태 | 내용 |
|---|---|---|
| `src/moon-run-stage.js` | 수정 | 날짜 표지판을 마주 보는 문에서만 보이게, 출발 지점 학생 위치, 소품 칸 비율(3:4) |
| `src/moon-path-ui.js` · `src/moon-run.css` | 수정 | 시작 카드 그림 자리(`start-card.webp`, 없으면 그림 없이 표시) |
| `scripts/verify-moon-path.mjs` | 수정 | `public/assets/generated/run-stage/`의 그림이 모두 열리는지 확인 추가 |
| `scripts/prepare-run-stage-art.mjs` | 새 파일 | 원본 PNG → 실행용 WebP 가공(타일 512px, 배경 하늘 투명 처리, 소품 4칸 정렬) |
| `public/assets/generated/run-stage/` | 새 폴더 | `night-ridge.webp`(41KB), `night-grass.webp`(60KB), `night-path.webp`(30KB) |

이 상태로 화면 캡처(1280×800, 코스 5지점)는 확인했다. **이 수정들 뒤에 `npm test`·`npm run build`·`scripts/verify-moon-path.mjs` 전체는 다시 돌리지 않았다.**

### 이미지 생성 상태

- 9장 중 3장 완료: `backdrop`, `grass`, `path`. 원본은 `asset-bank/original/run-stage-20261117/`(저장소 밖).
- 남은 6장: `observatory`, `props`(소나무·둥근 나무·덤불·등불 4칸), `door`, `wall`, `water`, `intro`. 무대 코드는 이 파일들이 생기면 바로 쓰고, 없으면 코드로 그린 모습을 쓴다(파일 이름은 `prepare-run-stage-art.mjs` 참조).
- **백그라운드에서 생성이 돌고 있을 수 있다.** `.tmp/run-stage/gen-all.sh`가 공용 잠금(`../_shared/run-stage-lock.sh image`)을 기다렸다가 세 장씩 만든다. 먼저 `pgrep -fl "run-stage/gen-all.sh"`와 `.tmp/run-stage/gen-images.log`를 확인한다. 돌고 있으면 새로 띄우지 않는다(같은 그림을 두 번 만들게 된다). 끝났거나 죽었으면 `nohup ./.tmp/run-stage/gen-all.sh >> .tmp/run-stage/gen-images.log 2>&1 &`로 다시 띄운다. 이미 있는 그림은 건너뛴다.
- 잠금은 달리기 스테이지 세션들이 함께 쓴다. 한 세션이 여러 장을 연달아 만들면 다른 세션은 그동안 차례가 오지 않는다(이 세션은 처음 50분 동안 한 장도 못 만들었다).
- **내장 임시 원본 3개가 아직 남아 있다.** 그림이 최종 화면에서 확인되면 한 장씩 `../_shared/run-stage-lock.sh image "/Volumes/T7 Shield/AI-Skills/custom/gpt-imagegen/scripts/gpt-image.sh" -c "<asset-bank 경로>.png"`로 지운다. 새로 생기는 6장도 같다. `-l`에는 다른 세션 그림도 보이니 이 프로젝트 것만 정리한다.
- 프롬프트 표 초안: `.tmp/run-stage/image-record.md`. 「구현 결과」를 쓸 때 계획 문서에 붙인다.

### 테스트·빌드 결과

| 명령 | 결과 | 시점 |
|---|---|---|
| `npm test` | 137개 통과 | 1차 커밋 직전 |
| `npm run build` | 성공(`moon-run-stage` 22.6KB, three 공유 청크 498KB는 기존 행성 뷰어와 같이 씀) | 1차 커밋 직후 |
| `scripts/verify-quest.mjs`(빌드 미리보기) | 기존 보너스 2종·엔딩 통과, 오류 없음 | 1차 커밋 직전 |
| `scripts/verify-moon-path.mjs`(로컬 dev, 빌드 미리보기, 운영 주소) | 5항목 통과: 키보드 1280×800 완주, 두 손가락 터치 1024×768 완주, 카드 방식, WebGL 없음, 옛 저장 | 1차 |
| 위 명령 전체 | **미실행** — 그림 적용 수정 뒤 | 2차 |
| 실물 태블릿·학생 사용 | 미실행 | - |

브라우저 스크립트 실행 값(이 맥에서 쓴 것): `PLAYWRIGHT_MODULE="/Volumes/T7 Shield/iscreammedia_sc34/_scratch/resume-five-20261114.IehEWIss/8/node_modules/playwright-core/index.mjs"`, `BROWSER_EXECUTABLE="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`, `TEST_URL=http://127.0.0.1:5183`, `TMPDIR`은 `.tmp/run-stage/tmp`. 구간별 화면 캡처는 `.tmp/run-stage/tour.mjs`(`MARKS`, `TEST_SIZES`, `SHOT_DIR`)와 `.tmp/run-stage/sheet.mjs`로 만든다.

### 확정된 결정

- 문 구성: 연습(3·7일째)은 정답+밝은 쪽 반대, 적용(10·17일째)은 정답+크기 다른 달, 도전(21·25일째)은 셋 다. 크기가 다른 달은 같은 쪽이 밝은 다른 날짜(3→8, 7→11, 10→5, 17→22, 21→26, 25→20일)이고 차이는 30%p 이상(테스트로 고정).
- 문의 달은 캔버스 텍스처가 아니라 `moonSVG()` DOM을 3D 좌표에 겹친다. 벽에 가려지지 않으므로 마주 보는 문 하나만 보여 준다.
- 캐릭터는 지도용 걷기 시트(`rabbit-walk.webp`, `student.webp`)를 그대로 쓴다. 캐릭터 동작 그림은 새로 만들지 않는다.
- 달, 날짜 글자, 별은 생성 그림에 넣지 않고 코드로 그린다. 원경 그림에도 달이 없다.
- 무대는 지구의 언덕이고 점프는 평범한 높이다.

### 다음에 할 일

1. 이미지 생성 상태를 확인하고 남은 6장을 받는다. 한 장씩 직접 열어 글자·로고·달이 없는지, 투명 배경(관측소·소품)이 실제로 투명한지, `props`가 네 개로 떨어져 있는지 본다. `props`가 네 개로 안 나뉘면 가공 스크립트가 오류를 낸다(다시 생성).
2. `node scripts/prepare-run-stage-art.mjs` → dev 서버(`.claude/launch.json`의 `nightsky-dev`, 5183)에서 `tour.mjs`로 구간별 화면을 본다. 볼 것: 나무가 문·달·버튼을 가리지 않는지, 관측소 크기와 문 위치가 도착 표시와 맞는지, 문짝·돌담 무늬가 늘어나지 않는지, 개울물 흐름, 시작 카드 그림.
3. 수정이 끝나면 `npm test`, `npm run build`, `verify-quest.mjs`, `verify-moon-path.mjs`(1280×800·1024×768)를 다시 돌린다.
4. 내장 임시 원본을 정리하고, `public/assets/CREDITS.md`에 그림 출처를 적고, 계획 문서 끝에 「구현 결과」와 이미지 기록을 붙인다. `graphify update .`도 실행한다.
5. 이번 작업 파일만 커밋·푸시하고 배포한다. 배포 명령(프로젝트 폴더에서): `HOME="/Volumes/T7 Shield/DevCaches/tools/wrangler-home" node "/Volumes/T7 Shield/DevCaches/tools/wrangler-4.154.0/node_modules/wrangler/bin/wrangler.js" deploy`. `TMPDIR`·`XDG_CACHE_HOME`·`WRANGLER_LOG_PATH`는 `.tmp/` 아래로 준다. 커밋 전후와 배포 전에 `find . -name '._*' -not -path './node_modules/*' -delete`.
6. 운영 주소에서 `TEST_URL=https://night-sky-explorer.yelsam.workers.dev`로 `verify-moon-path.mjs`를 돌리고 파일 해시를 대조한다.

### 남은 문제

| 등급 | 문제 | 재현 방법 | 상태 |
|---|---|---|---|
| 낮음 | 지나온 문은 투명해지지만 충돌은 남아 있다. 뒤로 되돌아가면 안 보이는 벽에 닿는다 | 문을 지난 뒤 뒤로 걷기 | 한 방향 코스라 그대로 둠 |
| 낮음 | 폰 가로(844×390)에서 제목 줄 글자 크기 줄이기가 적용되지 않는다 | 해당 크기로 보너스 열기 | 달·버튼은 가려지지 않음 |
| 확인 필요 | 나무 스프라이트 약 90개가 추가됐을 때의 태블릿 성능 | `props.webp` 적용 뒤 실기기 | 미측정 |

### 건드리면 안 되는 것

- `.claude/`, `.tmp/`, `output/`, `output-dist-before-publish-1794173279/`, `graphify-out/`, `docs/MAP-VILLAIN-HANDOFF-20261114.md`는 커밋에 넣지 않는다(이 작업 이전부터 추적 안 된 파일).
- `_shared/`와 다른 프로젝트 폴더는 읽기만 한다. 이미지 생성과 정리는 공용 잠금으로 한 장씩만 한다.
- 기존 보너스 두 개의 동작과 `state.bonus`의 기존 키, 저장 키는 바꾸지 않는다.
- `src/main.js`는 쓰지 않는 옛 진입 파일이다. 진입은 `src/application.js`다.

## 2026-11-16~17 흐름·상호작용·디자인 고도화

누르기만 반복되던 흐름을 줄이고, 장마다 다른 손동작과 장소 배경을 넣었다. 운영 주소는 그대로이고 매 단계 커밋·푸시·Cloudflare 배포 후 운영 빌드 파일명을 대조했다.

| 영역 | 바뀐 것 |
|---|---|
| 개념 패스 방지 | 학생 대신 관찰을 끝내던 '자동 관찰' 재생을 학습 화면에서 뺐다(`observation-player.js`는 남아 있지만 쓰지 않음). |
| 클릭 줄이기 | 묶음이 끝나면 다음 묶음으로 자동 전환, 달 6일 기록은 날짜 한 번 탭, 천체 8개 한 판, s4b 판별 탭 하나로 통합. |
| 글쓰기 → 문장 고르기 | s1b·s2b·s5b의 6번 타이핑을 학생 자료로 판정하는 문장 카드로 바꿈(`src/reflection-chips.js`). 틀린 문장은 저장되지 않고 이유 힌트만 준다. |
| 장마다 다른 손동작 | s1a 달 끌기, s2a 시간 막대 끌다 관측일에 붙이기, s3a 구름 닦아 행성 드러내기, s3b 궤도선에 끌어 놓기, s4a 가림판을 빛 길에 끌기, s5 별 잇기(`src/stage-gestures.js`). |
| 생성 이미지 | 장별 배경 5장(`public/assets/rooms`), 관측 기록 배지 5개·인증서 틀·경보 장면(`public/assets/ui`). 원본은 `references/generated/stage-rooms-20261116`, `ui-art-20261117`. |
| 디자인 | 실험 영역을 방 위 반투명 무대로, 안내는 알약 모양 한 줄, 팝업·버튼 토큰 통일(`src/design-refresh.css`), 보너스 드롭다운 → 카드, 같은 안내 중복 제거. |
| 음성 | s1a·s2a 힌트를 로컬 Qwen3-TTS 0.6B Base로 다시 만듦(ElevenLabs 크레딧 부족). 기록은 `docs/VOICE-PROVENANCE-20261117.json`. |

확인: `npm test` 128개, `scripts/verify-playthrough.mjs` 20개(드래그·닦기·가림판 포함), `scripts/verify-quest.mjs`, 1280×800·1024×600 화면 캡처 가로 넘침 없음. 실물 태블릿 터치와 학생 반응은 확인하지 않았다.

## 현재 상태 · 2026-11-12

5장 10개 학습 화면, 지도 복구, 29개 안내 음성, 5편 개념영상, 기록 보호, 코어·인증서가 구현되어 공개 운영 중이다. 최신 앱 소스는 `b93f505`이며 2026-11-12 납품 전 점검에서 세로 태블릿 배치, 달 관찰 표시, 영상 장면 이동, 성취기준 연결, 핵심 개념·다음 행동 안내와 달 표면 그림을 보강했다. 행성 성분별 묶기는 선택 탐구로 조정했다. 공개 파일 94개와 배포 빌드의 SHA-256 일치를 확인했다.

공개 주소는 [별빛 관측 연구소](https://night-sky-explorer.yelsam.workers.dev/)다. Cloudflare 활성 버전은 `cc5f3654-389d-4d56-bf43-6bb6b979825c`이며 2026-11-12 01시07분 KST에 배포했다.

최신 검증과 잔여 확인 사항은 [최종 검토](docs/reviews/RELEASE-REVIEW-20261112.md)와 [점수표](docs/reviews/SCORE-20261112.md)를 따른다. 아래에는 초기 MVP 인계 원문을 보존한다.

---

목표: D:\iscreammedia_sc34\13 nightsky에서 초4 과학 게임 MVP 구현. 사용자가 새 채팅에서 구현 진행을 요청했으므로 추가 시작 확인 없이 진행.

확정 사항:
- 메인은 2D. 자연 속 스테이지 선택 맵만 사선 시점 2.5D 픽셀 RPG이며 캐릭터가 이동해 장소에 진입.
- 장소 내부는 기존 시안 계열 2D. 3장 행성 조사 대상만 실제 3D 회전·확대. 태양계 배치는 2D.
- 5장×2학습 화면: 달 포착·표면 비교→여러 날 달 기록·예측 검증→행성 조사·태양계 구성→별/행성 비교·근거 판별→북극성 주변 관찰·패턴 비교.
- 다섯 관측 기록을 중앙 코어에 연결해 연구소 복구, 개인 결과 제공.
- 모든 화면 좌상단 홈·이전, 우상단 소리·설정. 관리자 전체 해금은 단일 선택이며 실제 완료 기록과 분리.
- 달토끼·별여우 NPC 유지. 이동 주인공은 미정으로 학생 아바타를 기본 가정.

완료: 원본 48개 분류·해시 검증, ZIP 해제 및 중복 확인, 이미지 43장 검토, 시나리오·3D 프롬프트 저장. 실행 코드와 새 PRD/TRD는 아직 없음.

다음: 논의안 기준 간결한 PRD/TRD 작성→전체 학습 흐름·맵·행성 뷰어·저장/이어하기 구현→브라우저 핵심 동작·빌드 검증. 기존 에셋 활용, 불필요한 확장 금지.

관련 파일: README.md, docs/SCENARIO_DISCUSSION.md, docs/3D_ASSET_PROMPTS.md, references/README.md, references/documents/의 심화 v2, references/images/, references/manifest.json.

주의: 구 PRD/TRD의 화면 번호·3D 정책은 최신 결정으로 대체. 공유 대화 원문은 접근 실패. 이미지 28의 은하=스피카 등 과학 오류를 복제하지 말 것. 모든 생성물·캐시·임시는 D: 사용, C: 복제 금지. 반말로 간결히 소통.
