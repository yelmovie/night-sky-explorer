# 배포 검토 보고서 — 별빛 관측 연구소 (13 nightsky) · 120점 채점·고도화

> 점검: 2026-12-01 밤 · 지침 `_shared/SCORE-120-20261201.md` · 운영 https://night-sky-explorer.yelsam.workers.dev
> 전: 운영 앱 `6061b0cd`. 후: 브랜치 `score-120-20261201`. 점수는 `SCORE-20261201.md`, 계획과 결과는 `docs/SCORE-120-20261201.md`.
> 방법: 운영 주소와 빌드 미리보기(`vite preview`)에서 헤드리스 Chrome(Playwright, `--mute-audio`)으로 조작·측정. 어사이드는 쓰지 않았다(고정 화면 크기·소리 끔·프로젝트 검증 스크립트 실행이 필요해 지침의 세 번째 방법). 같은 날 앞선 범위 점검은 `RELEASE-REVIEW-20261201.md`.

## 최종 판정

**조건부 배포 가능** — FAIL 0. 조건: 실물·수업 확인(A6·B16·B19·C19·D10·D13)과 교사 현장 검수(A12)가 남아 있다.

## 영역별 판정

| 영역 | 판정 | 근거 |
|---|---|---|
| A 교육적 품질 | PASS(A6·A12 NOT TESTED) | 성취기준 ↔ 10활동, 1·3·5장 「먼저 예상」 추가로 다섯 장 모두 예상 → 활동 → 되짚기, 무작위 코어 연결 5/5 거절 |
| B 기능 | PASS(B16·B19 NOT TESTED) | `verify-playthrough` 28항목(예상 3장 포함), `verify-delivery-regressions` 12항목, `verify-map-sky` 13항목, `verify-quest`, `verify-record-safety`, 성취 기록 저장·새로고침 |
| C 태블릿·UI | PASS / WARNING 2(지도) / C19 NOT TESTED | 화면 맞춤 111장면 0건, 활동 대비 실패 0, 높이 700px 이상 활동 버튼 48px 이상. 지도: 줌 125%·1024에서 이름표 잘림, Tab 미도달 2개(지도는 건드리지 않음) |
| D 성능 | PASS(D10·D13 NOT TESTED) | 첫 화면 1.28초·1272KB, 맥 헤드리스 56.6~60.4fps, 10번 드나든 뒤 힙 2.4MB |
| E 코드 | PASS / WARNING 1 | 단위 테스트 197개, 빌드 통과. 쓰이지 않던 4a CSS 154줄 삭제. 큰 CSS 층(E1·E2)은 사용자 결정으로 남김 |
| F 데이터·안전 | PASS | 새 키 `achievement`·`guesses`만 추가(옛 저장·깨진 값 열림), 교사 요약에 이름 없음·전송 없음 |
| G 배포 | PASS | `og.jpg` 200, 인증서·성취 요약 인쇄 각 1장, 운영 해시 대조(`docs/SCORE-120-20261201.md` 4절) |

## 낡은 검증 스크립트를 지금 흐름에 맞춤

- `verify-classroom.mjs`: 힌트 창은 왼쪽 아래에 붙는 디자인(`design-refresh.css`)이라 가운데 검사에서 뺌(운영본에서도 같은 실패 확인). 완주 기록은 공용 `shot-fixture`로.
- `verify-quest.mjs`: 마무리 영상(동작 켬)과 한 장면씩 넘기는 엔딩(동작 줄이기)을 나눠 확인.
- `verify-education.mjs`: 4a 첫 화면 확인을 가림판 실험 흐름으로.
- `verify-narration.mjs`: 안내 목소리 버튼이 설정 창으로 옮겨 간 것을 반영.
- `verify-playthrough.mjs`·`verify-map-sky.mjs`: 1·3·5장 「먼저 예상」 창을 고르고 들어감.
