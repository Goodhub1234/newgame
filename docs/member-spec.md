# 웹 오락실 회원 기능 명세서 (`docs/member-spec.md`)

## 1. 시스템 아키텍처

### 1.1. 기술 스택 및 연동 구조
- **프론트엔드**: 순수 HTML5, CSS3, Vanilla JavaScript (ES Modules, 외부 프레임워크 미사용)
- **백엔드/인증**: 기존 `lib/supabase.js`의 Supabase 클라이언트(`@supabase/supabase-js@2`) 재사용
- **인증 설계 (ID + 비밀번호 전용 UX)**
  - UI에서는 이메일을 일절 입력받거나 표시하지 않으며, 사용자는 **ID와 비밀번호**만 사용한다.
  - 내부적으로 `lib/auth.js`가 정규화된 ID를 RFC 2606 예약 도메인 기반 내부 가상 이메일 형식(`${loginId}@arcade.example.com`)으로 변환해 Supabase Auth(`signUp`, `signInWithPassword`)와 연동한다. (`.invalid`/`.local` 대신 표준 TLD 형태인 `example.com`을 사용하여 GoTrue 이메일 형식 검증 실패를 방지하고 실제 메일 발송 가능성도 차단한다.)
  - 회원가입 시 `signUp({ email, password, options: { data: { login_id, display_name, birth_date } } })`로 메타데이터를 전달하고, **DB `AFTER INSERT ON auth.users` 트리거(`handle_new_member`)**가 `member_profiles` 행을 트랜잭션 내에서 원자적으로 생성한다. 이를 통해 네트워크 끊김이나 세션 미발급으로 인한 "유령 계정(Auth 계정만 있고 프로필 누락)"을 방지한다.
  - Supabase 프로젝트의 `Confirm email` 옵션은 교육용 가상 계정 흐름에 맞게 비활성화하고, 서버 측 최소 비밀번호 길이도 `12` 이상으로 맞춘다. 비밀번호 해싱·세션 토큰·JWT 관리는 Supabase Auth에 위임한다.
  - 비밀번호 평문은 클라이언트의 `localStorage`나 별도 DB 테이블에 절대 저장하지 않는다.
- **실행 환경 전제**
  - ES Modules 및 인증 세션 쿠키/스토리지 동작을 위해 `http://localhost` 또는 HTTPS 환경에서 실행한다(`file://` 프로토콜 미지원).

### 1.2. 모듈 의존 구조
```text
index.html ──────────▶ lib/member-nav.js ──┐
                                           │
auth/signup.html ──▶ auth/signup.js ───────┤
auth/login.html  ──▶ auth/login.js  ───────┼──▶ lib/auth.js ──▶ lib/supabase.js
auth/profile.html ─▶ auth/profile.js ──────┤                        ▲
                          │                │                        │
                          └──▶ lib/member-scores.js ────────────────┘

[기존 보존 영역 - 미수정]
arcade-ranking.js / ranking.js ──▶ lib/scores.js ──▶ lib/supabase.js
lobby.js / games/*/multi.js    ──▶ lib/rooms.js  ──▶ lib/supabase.js
```

---

## 2. 입력 항목 및 유효성 검증 명세

### 2.1. 회원가입 (`auth/signup.html`) — 4개 항목

| 필드 | DOM `id` / `name` | 입력 타입 | 필수 여부 | 검증 규칙 | 비고 |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **ID** | `login-id` / `loginId` | `text` | 필수 | 앞뒤 공백 제거 후 소문자 정규화. 영문 소문자·숫자·`_`·`-` 조합 3~20자. 예약어(`admin`, `root`, `system`, `null`, `undefined`) 제외. **중복 불가**(사전 중복 확인 + DB `UNIQUE`). 가입 후 변경 불가 | `autocomplete="username"` |
| **이름** | `member-name` / `name` | `text` | 필수 | 앞뒤 공백 제거 후 1~20자 | 가상 이름 사용 안내 |
| **생년월일** | `birth-date` / `birthDate` | `text` | 선택/자유*(값 무검증)* | **검증하지 않음** (날짜 형식, 존재 날짜, 미래/과거 여부, 연령 검사 일체 미수행). 미입력 시 빈 문자열(`""`) 저장, 비정상 초대용량 입력 방지용 물리 상한(`maxlength="50"`)만 적용 | 입력 문자열 원문 그대로 저장 (`placeholder="예: 2000-01-01 (가상 정보, 검증 안 함)"`) |
| **비밀번호** | `password` / `password` | `password` | 필수 | **12자 이상** (`value.length >= 12`), 최대 72자, 공백만으로 이루어진 값 금지(`value.trim().length > 0`) | `minlength="12"`, `maxlength="72"`, `autocomplete="new-password"`, 보기/숨기기 토글 제공 |
| *(보조 UX)* 비밀번호 확인 | `password-confirm` / `passwordConfirm` | `password` | 필수(UI 확인용) | `password`와 정확히 일치할 것 (DB에 별도 저장하지 않음) | 12자 이상 입력 오타 방지용 |

> **생년월일 무검증 원칙 상세**: `birthDate`는 `type="date"` 브라우저 강제 검증 대신 `type="text"`를 사용하여 사용자가 어떤 가상 문자열을 입력해도 형식·유효성 오류로 막지 않는다. DB 컬럼도 `DATE` 대신 `TEXT`로 저장한다.

> **가상 정보 안내**: 폼 상단과 하단에 "실제 이름·생년월일 등 개인정보를 입력하지 말고 가상 정보만 입력하세요." 문구를 고정 표시한다.

### 2.2. 로그인 (`auth/login.html`) — 2개 항목

| 필드 | DOM `id` / `name` | 입력 타입 | 필수 여부 | 검증 규칙 |
| :--- | :--- | :--- | :---: | :--- |
| **ID** | `login-id` / `loginId` | `text` | 필수 | 앞뒤 공백 제거 후 소문자 정규화, 비어 있지 않을 것 |
| **비밀번호** | `password` / `password` | `password` | 필수 | 비어 있지 않을 것 (`autocomplete="current-password"`) |

- 로그인 실패 시 "ID 존재 여부"와 "비밀번호 불일치"를 분리해 알려주지 않고 `"아이디 또는 비밀번호를 확인하세요."`로 통합 응답한다.

---

## 3. 페이지 및 UI 기능 명세

### 3.1. 메인 헤더 (`index.html` + `lib/member-nav.js`)
- **고정 메뉴 (기존 보존 + 확장)**
  - `전체 게임` (`index.html`)
  - `채팅방 입장` (`lobby.html`)
  - `멀티 대전 입장` (접근성 `<details class="multi-menu">` / `<summary class="nav-btn">` 기반 드롭다운 메뉴, `Escape` 키 및 바깥 영역 클릭 시 자동 닫힘, 키보드 `Tab` 이동 지원):
    - 가위바위보 2인 대전 (`games/rps/multi.html`)
    - 블록 릴레이 2인 대전 (`games/tetris/duel.html`)
    - 맞고 2인 대전 (`games/gostop/multi.html`)
  - `랭킹` (`ranking.html`)
  - `소개` (`about.html`)
- **회원 상태 메뉴 (`#member-nav`)**
  - **초기 로딩 중**: 레이아웃 흔들림 최소화를 위해 자리 유지 (인증 확인 실패 시에도 비로그인 메뉴로 안전 폴백)
  - **비로그인 상태**:
    - `[로그인]` (`auth/login.html`)
    - `[회원가입]` (`auth/signup.html`)
  - **로그인 상태**:
    - 현재 사용자 표시: `<이름> (<ID>)` (`textContent` 사용, XSS 방지)
    - `[마이페이지]` (`auth/profile.html`)
    - `[로그아웃]` (`button`, 클릭 시 `signOutMember()` 실행 후 비로그인 상태로 즉시 갱신)
  - **멀티 탭 동기화**: `onAuthStateChange` 구독으로 다른 탭에서 로그인·로그아웃 시 헤더 UI가 자동 갱신된다.
- **보존 원칙**: 기존 5개 게임 카드, 각 게임의 실시간 TOP 5 랭킹 영역, 새로고침 버튼(`#refresh-all-rankings`)은 수정하지 않는다. 비로그인 사용자도 기존 게임·랭킹·채팅방·멀티 대전을 제한 없이 이용할 수 있다.

### 3.2. 회원가입 페이지 (`auth/signup.html`, `auth/signup.js`)
- 상단: `[← 오락실 홈]` (`../index.html`), `[로그인]` (`login.html`) 링크
- 가상 정보 사용 안내 배너
- 4개 입력 필드(ID, 이름, 생년월일, 비밀번호) + `[ID 중복 확인]` 버튼 + `[회원가입]` 제출 버튼
- 상태 알림 영역 (`role="status"`, `aria-live="polite"`)
- 동작 흐름:
  1. `[ID 중복 확인]` 클릭 시 정규화된 ID로 `checkLoginIdAvailable(loginId)` 호출 → `"사용 가능한 ID입니다."` 또는 `"이미 사용 중인 ID입니다."` 표시
  2. ID 입력값이 변경되면 기존 중복 확인 통과 상태를 초기화
  3. `[회원가입]` 제출 시 클라이언트 검증(ID 형식, 이름 비어있지 않음, 비밀번호 12자 이상; 생년월일은 미검증) → 버튼 비활성화 → `signUpMember(...)` 호출
  4. 성공 시 완료 메시지 표시 후 로그인 상태 유지하며 `../index.html` 또는 `profile.html`로 이동 (세션이 즉시 발급되지 않는 설정이면 `login.html`로 이동)
  5. 중복 ID 오류 발생 시 `"이미 사용 중인 ID입니다."` 안내 후 버튼 재활성화

### 3.3. 로그인 페이지 (`auth/login.html`, `auth/login.js`)
- 상단: `[← 오락실 홈]` (`../index.html`), `[회원가입]` (`signup.html`) 링크
- 이미 로그인된 상태에서 접근 시 `"이미 로그인되어 있습니다."` 안내 또는 `../index.html` / `profile.html`로 이동
- 2개 입력 필드(ID, 비밀번호) + `[로그인]` 제출 버튼
- 로그인 성공 시 `redirect` 쿼리 파라미터(동일 출처 상대 경로만 허용, 외부 URL 차단) 또는 `../index.html`로 이동

### 3.4. 마이페이지 (`auth/profile.html`, `auth/profile.js`)
- **접근 제어**: 페이지 로드 시 `getCurrentSession()` 확인 → 비로그인 시 `login.html?redirect=profile.html`로 리다이렉트. 다른 탭에서 로그아웃되어 `SIGNED_OUT` 이벤트가 발생하면 즉시 로그인 페이지로 이동한다.
- **표시 및 편집 영역**
  1. **내 회원 정보**: ID(읽기 전용), 이름, 생년월일(저장된 문자열 그대로, 미입력 시 `-`), 가입일시
  2. **프로필 수정 폼**: 이름(1~20자)과 생년월일(무검증, `maxlength="50"`)만 수정 가능 (`updateMyProfile({ name, birthDate })`). ID는 수정 불가.
  3. **내 게임 기록 (`lib/member-scores.js`)**: 게임별 최고 점수 및 최근 기록 목록. 기존 5개 게임 코드를 수정하지 않는 1차 구현 단계에서는 `member_scores`가 비어 있을 수 있으므로 `"아직 저장된 회원 기록이 없습니다."` 빈 상태 UI를 정상 표시하며, 향후 게임 연동 시 별도 UI 변경 없이 즉시 기록이 노출되도록 준비한다.
  4. **빠른 이동 & 계정 동작**: `[오락실 홈]`, `[채팅방 입장]`, `[멀티 대전]`, `[로그아웃]`
- 모든 사용자 문자열은 `innerHTML` 대신 `textContent`로 렌더링하여 XSS를 차단한다.

### 3.5. 공통 스타일 (`auth/auth.css`)
- 기존 `arcade.css`의 실제 다크 테마 토큰과 통일:
  - 배경 `#1b2838` (`--steam-bg`), 헤더 `#171a21` (`--steam-header`), 카드 `#16202d` (`--steam-row`), 입력/버튼 `#2a475e` (`--steam-input`), 강조 시안 `#47bfff` (`--steam-cyan`), 보조 텍스트 `#c7d5e0` (`--steam-sub`) / `#8f98a0` (`--steam-muted`)
- 모든 버튼·입력창 최소 높이 `44px`, 키보드 포커스 링(`:focus-visible`) 지원
- 모바일(`360px` 이상)에서 가로 스크롤 없이 1열 중앙 카드 레이아웃 유지

---

## 4. 공통 모듈 인터페이스 명세

### 4.1. `lib/auth.js`
| 함수명 | 입력 | 반환 / 동작 |
| :--- | :--- | :--- |
| `normalizeLoginId(rawId)` | `string` | `trim().toLowerCase()` 처리된 ID 문자열 |
| `validateLoginId(loginId)` | `string` | `/^[a-z0-9_-]{3,20}$/` 및 예약어 제외 검사 결과 `{ ok, message }` |
| `validatePassword(password)` | `string` | `password.length >= 12 && password.length <= 72 && password.trim().length > 0` 검사 결과 `{ ok, message }` |
| `toInternalEmail(loginId)` | `string` | 정규화된 ID를 내부 가상 이메일(`${loginId}@arcade.example.com`)로 변환 |
| `checkLoginIdAvailable(loginId)` | `string` | `Promise<boolean>` — Supabase RPC(`check_login_id_available`)로 사용 가능 여부 조회 |
| `signUpMember({ loginId, name, birthDate, password })` | `object` | 검증(생년월일 제외) 후 메타데이터 포함 `supabase.auth.signUp()` 호출 (DB 트리거가 `member_profiles` 자동 생성) |
| `signInMember({ loginId, password })` | `object` | 내부 가상 이메일 변환 후 `signInWithPassword` 수행 |
| `signOutMember()` | 없음 | `supabase.auth.signOut()` 수행 |
| `getCurrentSession()` | 없음 | 현재 Supabase Auth 세션 반환 (없으면 `null`) |
| `getCurrentProfile()` | 없음 | 현재 로그인 사용자의 `member_profiles` 행 반환 (없으면 `null`) |
| `updateMyProfile({ name, birthDate })` | `object` | 본인 `display_name`(1~20자), `birth_date`(무검증, 최대 50자) 수정 |
| `onAuthStateChange(callback)` | `function` | 인증 상태 변경 구독 및 구독 해제 함수 반환 |

### 4.2. `lib/member-nav.js`
| 함수명 | 입력 | 동작 |
| :--- | :--- | :--- |
| `initMemberNav({ containerSelector, basePath })` | `object` | 현재 세션·프로필 조회 후 비로그인(`로그인/회원가입`) 또는 로그인(`이름(ID)/마이페이지/로그아웃`) UI 렌더링 및 상태 변화 자동 반영 |

### 4.3. `lib/member-scores.js`
- 기존 `lib/scores.js`와 공개 `scores` 테이블은 수정하지 않고 유지한다.
- 로그인 회원의 개인 기록 조회·저장을 위한 확장 인터페이스 제공:

| 함수명 | 입력 | 동작 |
| :--- | :--- | :--- |
| `saveMemberScore(game, score)` | `string`, `number` | 로그인 상태일 때만 `member_scores`에 본인(`auth.uid()`) 기록 저장 (비로그인 시 오류 없이 건너뛰거나 명시적 결과 반환) |
| `getMyScores(limit = 20)` | `number` | 현재 로그인 사용자의 최근 점수 기록 조회 |
| `getMyBestScores()` | 없음 | 게임별(`rps`, `tetris`, `blackjack`, `megaslash`) 본인 최고 점수 집계 반환 |

---

## 5. 데이터 모델 및 보안 설계 개요 (다음 장 `docs/member-schema.sql` 설계 기준)

> 실제 SQL 작성 및 실행은 다음 장에서 진행한다.

### 5.1. 테이블 구조안
1. **`public.member_profiles`**
   - `user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`
   - `login_id text NOT NULL CHECK (login_id ~ '^[a-z0-9_-]{3,20}$')` + `UNIQUE (lower(login_id))` 인덱스 (대소문자 무관 중복 방지)
   - `display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 1 AND 20)`
   - `birth_date text NOT NULL DEFAULT '' CHECK (char_length(birth_date) <= 50)` (**형식·날짜·연령 CHECK 제약 없음**)
   - `created_at timestamptz NOT NULL DEFAULT now()`
   - `updated_at timestamptz NOT NULL DEFAULT now()`
2. **`public.member_scores`** (기존 `public.scores` 테이블과 분리하여 기존 공개 랭킹 완전 보존)
   - `id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY`
   - `user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
   - `game text NOT NULL CHECK (game IN ('rps', 'tetris', 'blackjack', 'megaslash'))`
   - `score integer NOT NULL CHECK (score >= 0 AND score <= 1000000)`
   - `created_at timestamptz NOT NULL DEFAULT now()`
   - 인덱스: `(user_id, created_at DESC)`, `(user_id, game, score DESC)`

### 5.2. 트리거, RLS(Row Level Security) 및 함수 설계 원칙
- **자동 프로필 생성 트리거 `handle_new_member()`**: `AFTER INSERT ON auth.users`에서 `SECURITY DEFINER SET search_path = ''`로 동작하여 `raw_user_meta_data`의 `login_id`, `display_name`, `birth_date`를 `public.member_profiles`에 원자적으로 삽입한다.
- `member_profiles`: RLS 활성화. `SELECT` / `UPDATE` 모두 `auth.uid() = user_id` 조건으로 본인 데이터만 접근 허용하며, `UPDATE` 시 `login_id` 변경은 불가하도록 트리거 또는 정책으로 보호한다.
- `member_scores`: RLS 활성화. `SELECT` / `INSERT` 모두 `auth.uid() = user_id` 조건으로 본인 기록만 조회·등록 허용.
- ID 중복 확인 RPC `check_login_id_available(p_login_id text) RETURNS boolean`:
  - `SECURITY DEFINER SET search_path = ''` 함수로 `public.member_profiles`에서 존재 여부만 `boolean`으로 반환하여, 익명 사용자가 전체 회원 목록을 조회하지 못하도록 차단한다.
  - `REVOKE ALL ON FUNCTION ... FROM PUBLIC` 후 `GRANT EXECUTE ... TO anon, authenticated`로 최소 권한만 부여한다.

---

## 6. 예외 처리 명세

| 상황 | 처리 방식 |
| :--- | :--- |
| **ID 중복** | 중복 확인 또는 가입 시 `"이미 사용 중인 ID입니다."` 표시, 가입 중단 |
| **ID 형식 오류** | `"ID는 영문 소문자, 숫자, _, - 조합 3~20자로 입력하세요."` 표시 |
| **비밀번호 12자 미만 / 공백 전용 / 확인 불일치** | `"비밀번호는 12자 이상 입력하세요."` / `"비밀번호가 일치하지 않습니다."` 표시, 제출 차단 |
| **생년월일 임의 문자열/빈값** | 오류 없이 허용하여 입력값 그대로 저장 (50자 초과만 입력 길이 제한) |
| **로그인 실패** | `"아이디 또는 비밀번호를 확인하세요."` 통합 메시지 표시 |
| **Supabase 요청 제한(Rate Limit)** | `"요청이 너무 많습니다. 잠시 후 다시 시도하세요."` 안내 표시 |
| **비로그인 마이페이지 접근** | `auth/login.html?redirect=profile.html`로 이동 |
| **외부 URL 리다이렉트 시도** | `redirect` 파라미터가 `http://`, `https://`, `//`, `\` 등으로 시작하거나 허용된 내부 페이지 목록 외 경로이면 무시하고 `../index.html`로 이동 (Open Redirect 방지) |
| **다른 탭에서 로그아웃 발생** | `onAuthStateChange`로 감지해 메인 헤더 즉시 갱신, 마이페이지는 로그인 페이지로 이동 |
| **네트워크/Supabase 오류** | 사용자 친화적 안내 문구 표시, 버튼 재활성화, 민감 정보 콘솔 출력 금지 |
| **중복 클릭 제출** | 요청 처리 중 제출 버튼 `disabled` 처리 후 `finally`에서 복구 |

---

## 7. 완료 조건 및 테스트 체크리스트 (다음 장 검증 기준)

### 정상 동작 테스트
- [ ] 가상 ID, 가상 이름, 임의 생년월일 문자열(예: `""`, `"2099-99-99"`, `"가상생일"`), 12자 이상 비밀번호 및 확인 일치로 회원가입이 성공하는가?
- [ ] 가입한 ID와 비밀번호만으로 로그인이 성공하고 메인으로 이동하는가?
- [ ] 로그인 후 페이지 새로고침 시 로그인 상태가 유지되는가?
- [ ] 메인 헤더에 비로그인 시 `[로그인]`, `[회원가입]`이, 로그인 시 `[마이페이지]`, `[로그아웃]`과 사용자 정보가 표시되는가?
- [ ] 메인의 `[채팅방 입장]` 및 `[멀티 대전 입장]` 드롭다운(키보드·클릭·`Escape` 닫기 포함)으로 채팅방 및 각 멀티 대전 페이지로 정상 이동하는가?
- [ ] 마이페이지에서 본인 정보(ID, 이름, 생년월일)가 정확히 표시되고, 이름·생년월일 수정이 저장되는가?
- [ ] `[로그아웃]` 클릭 시 세션이 종료되고 현재 탭과 다른 열려 있는 탭 모두 비로그인 메뉴로 전환되는가?

### 예외 테스트
- [ ] 이미 가입된 ID(대소문자 변형 포함) 또는 예약어(`admin` 등)로 가입 시 차단되는가?
- [ ] 비밀번호가 11자 이하이거나 공백 12자이거나 확인란과 다를 때 회원가입이 차단되는가?
- [ ] 잘못된 ID 또는 비밀번호로 로그인 시 통합 오류 메시지가 표시되는가?
- [ ] 비로그인 상태로 `auth/profile.html` 직접 접속 시 로그인 페이지로 리다이렉트되는가?
- [ ] `login.html?redirect=https://example.com` 또는 `//evil.com` 같은 외부 URL 리다이렉트가 차단되는가?

### 회귀 테스트 (기존 기능 보존)
- [ ] 기존 5개 게임(가위바위보, 테트리스, 블랙잭, 메가 슬래시, 맞고)이 비로그인·로그인 상태 모두에서 정상 동작하는가?
- [ ] 메인 TOP 5 실시간 랭킹과 `ranking.html` 상세 랭킹이 기존 데이터 그대로 정상 조회되는가?
- [ ] `lobby.html` 채팅방 및 기존 멀티 대전 3종이 정상 동작하는가?
