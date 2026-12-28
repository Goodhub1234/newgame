# 1대1 대전 테트리스 개발 진행 현황 (`t_progress.md`)

## 1. 프로젝트 현황 요약

* **현재 단계:** 게임 종료 후 점수 저장 / 저장하지 않기 UI 연동 완료 (브라우저 실기 테스트 대기)
* **진행률:** 90%
* **다음 목표:** 브라우저(로컬 HTTP 서버)에서 게임 종료 후 점수 저장·중복 클릭 방지·저장하지 않기 동작 확인

---

## 2. 변경 파일
- `games/tetris/index.html`
- `games/tetris/style.css`
- `games/tetris/script.js`
- `docs/t_progress.md`

## 3. 구현 완료 내역
- [x] `PlayerBoard` 22×10 그리드, 7-Bag 생성기, Hold, Next 3, 고스트 블록, SRS Wall Kick 회전, 하드 드롭
- [x] 1대1 대전 `GameManager`, 공격/상쇄(`garbageQueue`), Back-to-Back/콤보 보너스, 위험 경고 테두리, 팝업
- [x] 휴리스틱 AI (`AIController`): 0~100(10단위) 시작/플레이 중 실시간 난이도 선택 버튼 + 플레이어 점수(1,000점당 +5) 및 AI Top Out 시(난이도 +5 증가 후 AI 보드 초기화) 점진적 난이도 상승
- [x] PC(키보드 DAS/ARR, 대칭 레이아웃) & 모바일(터치 패드, 미니 AI 보드) 반응형 UI
- [x] 게임 종료(`state === "GAME_OVER"`) 모달에 별명 입력, `lib/scores.js`의 `saveScore(nickname, "tetris", finalScore)` 재사용 점수 저장 버튼(동적 `import("../../lib/scores.js")`로 게임 로딩 비차단, 1,000,000 상한 보정, `file://` 안내 메시지 통일), `저장하지 않기` 버튼, 중복 클릭 방지(`isSavingScore`, `scoreHandled`, `matchId`, 버튼/입력 비활성화) 구현 (기존 게임 로직 유지)

## 4. 테스트 결과
- 정적 검증: 실행 성공 (HTML-JS `getElementById` 47개 일치, 동적 `import("../../lib/scores.js")` 및 `"tetris"` 인자 확인)
- 자동화 CLI 검증: 미실행 (`node` 미설치 환경)
- 브라우저 수동 테스트: 미실행 (점수 저장은 로컬 HTTP 서버 환경에서 확인 필요, 게임플레이는 `file://`·HTTP 모두 동작)

## 5. 다음 작업
- 로컬 HTTP 서버에서 `games/tetris/index.html`을 열어 게임 종료 후 별명 입력·점수 저장·연타 중복 방지·저장하지 않기·실패 시 재시도 및 리매치 초기화 동작 확인
