# 가위바위보 (RPS) 진행 상황

## 목표
- `docs/r_plan.md` 및 `docs/r_spec.md` 명세에 따라 캠퍼스 가위바위보 웹 게임 구현

## 할 일 목록
- [x] HTML 기본 구조 작성 (`games/rps/index.html`)
- [x] CSS 스타일링 및 반응형 적용 (`games/rps/style.css`)
- [x] JavaScript 게임 로직 구현 (`games/rps/script.js`)
- [x] 5라운드 종료(`finished`) 후 `lib/scores.js`의 `saveScore` 연동 (`wins * 100 + draws * 50`, 별명 입력, 저장/저장하지 않기, 중복 클릭 및 오류 처리, 입력 중 단축키 충돌 방지)
- [ ] 브라우저 실기 테스트 및 마무리

## 변경 파일
- `games/rps/index.html` (선택 버튼 그림 영역, 게임 종료 점수 저장 UI 추가)
- `games/rps/style.css` (`다음 라운드` 노란색, `재시작` 빨간색 버튼, 점수 저장 영역 스타일 추가)
- `games/rps/script.js` (SVG 가위·바위·보 그림, 공통 `saveScore` 연동 및 중복 클릭/오류/입력창 단축키 처리)
- `docs/r_progress.md`

## 테스트 결과
- 정적 검증: 실행 성공 (HTML-JS `getElementById` 일치, 동적 `import("../../lib/scores.js")` 및 `"rps"` 인자 확인)
- 자동화 CLI 검증: 미실행 (`node` 미설치 환경)
- 브라우저 수동 테스트: 미실행 (`docs/r_spec.md` 체크리스트 및 점수 저장·중복 클릭 방지 확인 필요)

## 다음 작업
- 브라우저에서 `games/rps/index.html`을 열어 `docs/r_spec.md` 체크리스트(R01~R09) 검증
