# MEGA SLASH 기술 명세서 (`m_spec.md`)

## 1. 시스템 아키텍처

* **기술 스택:** 순수 HTML5 Canvas 2D, CSS3, Vanilla JavaScript (ES6+, 외부 라이브러리·프레임워크·백엔드 없음)
* **파일 경로 (구현 시 생성 예정):**
  * `games/megaslash/index.html` — 시맨틱 레이아웃, 타이틀/테크랩/파츠선택/결과 오버레이, 모바일 터치 패드
  * `games/megaslash/style.css` — 웹 오락실 다크 테마 토큰(`#0F172A`, `#1E293B`) + 네온 시안/옐로 아케이드 스타일
  * `games/megaslash/script.js` — 게임 루프, 물리/충돌, 전투/AI, 절차적 픽셀 렌더링, `localStorage` 영구 저장
  * *(메인 연동 시)* `index.html`에 게임 카드 1종 추가, 기존 `games/rps`, `games/tetris`, `games/blackjack` 무수정 유지
* **내부 모듈 구조 (단일 `script.js` 내 클래스/모듈 분리):**

```text
+-----------------------------------------------------------------+
|                           GameEngine                            |
| (requestAnimationFrame 고정/가변 dt 루프, 상태 머신, Hitstop)     |
+--------+-----------------+-------------------+------------------+
         |                 |                   |
         v                 v                   v
  +--------------+  +--------------+    +---------------+
  | InputManager |  |  CombatCore  |    | ProgressStore |
  | (Key / Touch)|  | (Physics,    |    | (localStorage |
  +--------------+  |  Hitbox, AI, |    |  TP, Unlocks, |
                    |  Waves, Loot)|    |  Best Record) |
                    +------+-------+    +---------------+
                           |
                           v
                    +--------------+
                    |   Renderer   |
                    | (Canvas 2D   |
                    |  Pixel Art,  |
                    |  HUD, VFX)   |
                    +--------------+
```

---

## 2. 상태 머신 (Game State Machine)

게임은 항상 아래 6가지 상태 중 하나에 위치한다.

| 상태 코드 | 설명 | 활성 UI / 조작 |
| :--- | :--- | :--- |
| `TITLE` | 난이도 3단계 선택, 최고 기록 확인, 게임 시작 대기 | 난이도 버튼, `[출격]`, `[TECH LAB]`, `[홈]` |
| `TECH_LAB` | 누적 TP로 특수능력 5종 조회 및 영구 해제 (타이틀/정비에서 진입) | 능력 해제 버튼, TP 초기화, `[닫기]` |
| `PLAYING` | 실시간 액션 전투 진행 (고정 60fps 기준 `dt` 보정, 최대 `dt <= 0.05s`) | 이동·점프·공격·대시·특수능력, `[일시정지]` |
| `UPGRADE_PICK` | 웨이브 클리어 시 업그레이드 파츠 3택 모달 표시 (전투 정지) | 파츠 카드 3개 중 1개 선택, `[TECH LAB]` 진입 가능 |
| `PAUSED` | 게임 루프 일시 정지 | `[계속하기]`, `[다시 시작]`, `[타이틀]`, `[홈]` |
| `RESULT` | 보스 격파(`VICTORY`) 또는 플레이어 HP 0(`DEFEAT`) | 획득 TP·최대 콤보·클리어 시간 정산, `[재도전]`, `[TECH LAB]`, `[타이틀]` |

**상태 전이:**
`TITLE` ↔ `TECH_LAB` / `TITLE` → `PLAYING` ↔ `PAUSED` / `PLAYING` → `UPGRADE_PICK` → `PLAYING` / `PLAYING` → `RESULT` → `TITLE` 또는 `PLAYING`

---

## 3. 캔버스 좌표계 및 물리 엔진 명세

* **논리 해상도:** `960 × 540` (16:9 고정 내부 좌표계, CSS로 컨테이너에 맞춰 스케일링)
* **중력 및 점프 상수:**
  * 중력 가속도: `GRAVITY = 1850 px/s²`, 최대 낙하 속도 `MAX_FALL = 820 px/s`
  * 기본 점프 초속: `JUMP_VY = -660 px/s`
  * **가변 점프:** 상승 중(`vy < -180`) 점프 키를 떼면 `vy *= 0.48`로 즉시 감쇠
  * **코요테 타임(Coyote Time):** 발판 이탈 후 `90ms` 동안 점프 입력 허용
  * **점프 버퍼(Jump Buffer):** 착지 직전 `100ms` 이내의 점프 입력을 착지 프레임에 즉시 실행
* **발판(Platform) 구조:**
  * 바닥(Solid Ground): `y = 480`, `width = 960`
  * 통과형 발판(One-Way Platform): 플레이어가 하강 중(`vy >= 0`)이고 직전 프레임 발밑이 발판 상단 위에 있을 때만 착지. `↓ + 점프` 입력 시 `dropThroughTimer = 180ms` 동안 통과 허용.
  * 기본 아레나 발판 배치: 좌측 2층(`x: 90~310, y: 365`), 우측 2층(`x: 650~870, y: 365`), 중앙 3층(`x: 360~600, y: 255`)
* **충돌 판정:** 모든 엔티티 및 공격 판정은 **AABB (Axis-Aligned Bounding Box)** 교차 검사 사용.

---

## 4. 핵심 데이터 구조 명세

### 4.1. 플레이어 (`Player`)

```js
{
  x, y, w: 34, h: 46, vx, vy, facing: 1, // 1: 우, -1: 좌
  hp, maxHp, sp, maxSp: 100,
  onGround: false, onWall: 0, // -1: 좌벽, 1: 우벽
  jumpsUsed: 0, maxJumps: 1,  // 에어 스러스터 해제 시 2
  invulnTimer: 0,             // 피격 무적 (0.85s)
  dashTimer: 0, dashCd: 0,
  comboStep: 0,               // 0(대기), 1, 2, 3
  comboWindow: 0,             // 다음 타수 연계 가능 시간 (0.45s)
  attackTimer: 0, busterCd: 0,
  overdriveTimer: 0,
  parts: { head: null, body: null, arm: null, foot: null }, // { id, level: 1..3 }
  skillCds: { phantomDash: 0, plasmaWave: 0, gigaDrop: 0, gigaNova: 0 }
}
```

### 4.2. 난이도 설정 테이블 (`DIFFICULTY_CONFIG`)

```js
const DIFFICULTY_CONFIG = {
  rookie:    { label: 'ROOKIE',    playerHp: 140, enemyHp: 0.75, enemyDmg: 0.70, projSpeed: 0.80, dropRate: 0.40, tpMult: 1.0, eliteChance: 0.05 },
  hunter:    { label: 'HUNTER',    playerHp: 100, enemyHp: 1.00, enemyDmg: 1.00, projSpeed: 1.00, dropRate: 0.28, tpMult: 1.3, eliteChance: 0.18 },
  nightmare: { label: 'NIGHTMARE', playerHp: 80,  enemyHp: 1.45, enemyDmg: 1.50, projSpeed: 1.25, dropRate: 0.20, tpMult: 1.8, eliteChance: 0.35 }
};
```

### 4.3. 영구 저장 스키마 (`localStorage` 키: `megaslash_save_v1`)

```js
{
  tp: 0,                          // 현재 보유 테크 포인트
  totalTpEarned: 0,               // 누적 획득 포인트
  unlocks: {
    // 전용 패시브 6종
    airThruster: false, energyReactor: false, nanoRepair: false, comboCore: false, saberMastery: false, overloadShield: false,
    // 액티브 14종 (미장착 시 자동 대기 패시브 전환)
    phantomDash: false, plasmaWave: false, gigaDrop: false, gigaNova: false,
    stimpack: false, whirlwind: false, blinkStrike: false, frozenOrb: false, blessedHammer: false,
    corpseExplosion: false, psiStorm: false, meteor: false, flashBeam: false, nuclearLaunch: false
  },
  equippedSlots: { E: null, R: null, A: null, S: null, D: null, F: null },
  bestRecords: {
    rookie:    { cleared: false, bestScore: 0, bestTimeSec: null },
    hunter:    { cleared: false, bestScore: 0, bestTimeSec: null },
    nightmare: { cleared: false, bestScore: 0, bestTimeSec: null }
  }
}
```

* `localStorage`가 차단되거나 JSON 파싱 오류 발생 시 메모리 기본값으로 폴백하여 콘솔 에러 없이 정상 실행한다.

---

## 5. 전투·스킬·파츠 처리 알고리즘

### 5.1. 공격 판정 및 대미지 계산

1. 세이버 스윙 발생 시 활성 프레임(`activeTime`) 동안 플레이어 전방(또는 공중 360도)에 `AttackHitbox` 생성.
2. 각 히트박스는 `hitIds: Set<number>`를 가져 동일 스윙에서 같은 적을 중복 타격하지 않음.
3. 대미지 공식:
   $$\text{Damage} = \text{round}\big(\text{BaseDmg} \times (1 + \text{ArmBonus}) \times \text{CritMult}\big)$$
   * 기본 치명타 확률 `8%` (+ HEAD 파츠 보너스), 기본 치명타 배율 `1.5` (타겟 스캐너 Lv.3 시 `1.8`).
4. 적중 시:
   * 플레이어 SP `+6` 충전 (콤보 유지 타이머 `3.5s` 갱신)
   * `hitstopTimer = 0.035` (보스 피니시/크리티컬 시 `0.055`)
   * 적 넉백 적용 및 대미지 플로팅 텍스트·스파크 파티클 생성

### 5.2. 웨이브 및 보스 진행 로직

* 총 3섹터, 각 섹터 3웨이브(섹터 3은 2웨이브 + 최종보스):
  * **웨이브 클리어 조건:** 해당 웨이브의 모든 예약 스폰이 완료되고 활성 적 수가 `0`이 될 때.
  * **웨이브 보상:** 보스 직전 및 일반 웨이브 클리어 시 `UPGRADE_PICK` 상태로 전이하여 파츠 3종 중 1종 선택.
    * 3택 풀 구성: 미장착 슬롯 파츠와 현재 장착 중인 파츠(Lv.3 미만) 중에서 중복 없이 3개 무작위 추출.
  * **보스전 진입:** 화면 중앙에 `WARNING!` 배너 1.6초 연출 후 보스 스폰, 상단 중앙에 보스 전용 HP 바 표시.

### 5.3. 특수능력 장착·발동 및 미장착 패시브 전환 규칙 (총 20종)

* **전용 패시브 6종 (`passive: true`):** 해금 즉시 상시 적용 (`airThruster`, `energyReactor`, `nanoRepair`, `comboCore`, `saberMastery`, `overloadShield`).
* **액티브 14종 (`E`, `R`, `A`, `S`, `D`, `F` 6슬롯):**
  * **장착 상태:** 해당 키 입력 시 `sp >= spCost && skillCds[id] <= 0` 충족하면 액티브 기술 발동(`gigaDrop`은 공중 전용).
  * **미장착 대기 상태 (`isStandbyPassive(id)`):** 해금되었으나 6슬롯 어디에도 장착되지 않은 액티브 능력은 자동으로 해당 스킬의 대기 패시브 효과가 발동된다.
    * `phantomDash`: 대시 쿨타임 -18% & 대시 무적 +0.08s
    * `plasmaWave`: 세이버 3타 적중 시 0.35s 감전 경직
    * `gigaDrop`: 공중 공격 피해 +20%
    * `gigaNova`: 모든 액티브 쿨타임 -12%
    * `stimpack`: 상시 공속 +10%, 이동 속도 +8%
    * `whirlwind`: 세이버·공중 베기 범위 +15%
    * `blinkStrike`: 피격 시 12% 회피 & 피격 무적 +0.3s
    * `frozenOrb`: 버스터 적중 시 25% 확률 0.5s 빙결 경직
    * `blessedHammer`: 6초마다 빛의 망치 1개 자동 소환
    * `corpseExplosion`: 적 처치 시 30% 확률 소형 연쇄 폭발(피해 26)
    * `psiStorm`: 모든 액티브 스킬 피해 +15%
    * `meteor`: 5초마다 공격 적중 시 화염 폭발 추가 피해 +12
    * `flashBeam` (**섬광**): 버스터(총알) 피해 +30% & 탄속 +20%
    * `nuclearLaunch`: 보스·엘리트 피해 +20% & 획득 TP +15%
* **섬광(`flashBeam`):** `0.42s` 무적 차징 후 전방 전체(`width 960, height 68`) 관통 초대형 광선 발사.
* **핵미사일 투하(`nuclearLaunch`):** `1.1s` 레이저 조준 경고(`NUCLEAR LAUNCH DETECTED`) 후 전 화면 초고위력 다단 핵폭발 + `4.0s` 방사능 화염 지대.

---

## 6. 그래픽 및 연출 명세 (Zero-Asset Canvas 2D)

* 외부 이미지/스프라이트 시트 없이 Canvas 2D 도형·픽셀 그리드 렌더러로 구현:
  * **플레이어:** 클래식 블루 아머 실루엣, 장착 파츠(HEAD/BODY/ARM/FOOT)에 따라 포인트 컬러·바이저·어깨 장갑·세이버 색상 변화.
  * **세이버 궤적:** 호(Arc) 형태의 네온 시안/그린 잔상 폴리곤 (`globalAlpha` 감쇠).
  * **배경:** 2단계 패럴랙스 그리드 + 섹터별 테마 컬러(섹터1: 네온 블루, 섹터2: 퍼플, 섹터3: 크림슨).
  * **사운드:** MVP는 무음 기본, 선택적 Web Audio API 신스 효과음 토글(기본 ON/OFF 스위치, 사용자 첫 입력 후 AudioContext 초기화).

---

## 7. 입력 및 반응형 UI 명세

### 7.1. PC 키보드 매핑 (`Q W E R A S D F` 전투 키 체계)

| 동작 | 기본 키 | 대체 키 |
| :--- | :--- | :--- |
| 좌우 이동 | `←` / `→` | - |
| 아래(발판 통과) | `↓` | - |
| 점프 / 벽 차기 / 더블점프 | `Space` | `↑` |
| 대시 | `Shift` | `C` |
| 보조 버스터 (총알) | `Q` | `X` |
| 세이버 3단 베기 (칼) | `W` | `Z` |
| 특수기술 슬롯 1~6 | `E` / `R` / `A` / `S` / `D` / `F` | - |
| 일시정지 | `Esc` | `P` |

### 7.2. 모바일 터치 및 반응형 규칙

* **공통 디자인 토큰:** 배경 `#0F172A`, 패널 `#1E293B`, 기본 텍스트 `#F8FAFC`, 보조 `#CBD5E1`, 강조 시안 `#38BDF8`, 포인트 골드 `#FBBF24`, 위험 `#FB7185`
* **PC (`min-width: 768px`):** 상단 바 + 중앙 16:9 캔버스 + 하단 파츠/스킬 상태 바.
* **모바일 (`max-width: 767px`):** 상단 압축 헤더(`44px`) + 중앙 캔버스 + 하단 멀티터치 가상 컨트롤러(`touch-action: none; user-select: none;`, 버튼 최소 크기 `44×44px`). 가로 스크롤 없음.

---

## 8. 테스트 체크리스트 (QA Checklist)

### 정상 동작 테스트
* [ ] 타이틀 화면에서 `ROOKIE` / `HUNTER` / `NIGHTMARE` 3단계 난이도를 처음부터 제한 없이 선택해 시작할 수 있는가?
* [ ] 가변 점프, `↓ + 점프` 발판 통과, 벽 차기, 코요테 타임이 자연스럽게 동작하는가?
* [ ] 세이버 3단 콤보와 공중 회전 베기가 적을 중복 타격하지 않고 히트스톱·콤보 카운트를 정상 갱신하는가?
* [ ] 적 처치 및 캡슐 파괴 시 아이템(HP, SP, TP, 오버드라이브)이 드롭되고 획득 효과가 적용되는가?
* [ ] 웨이브 클리어 시 업그레이드 파츠 3택 모달이 표시되고 장착·레벨업(최대 Lv.3) 효과가 즉시 반영되는가?
* [ ] 획득한 TP로 `TECH LAB`에서 특수능력을 해제하면 즉시 전투에서 사용 가능하며 새로고침 후에도 유지되는가?
* [ ] 섹터 1~3 및 보스 격파 시 `VICTORY`, HP 0 시 `DEFEAT` 결과 화면과 TP 정산이 정상 작동하는가?
* [ ] `[홈]` 버튼 클릭 시 메인 웹 오락실(`../../index.html`)로 정상 복귀하는가?

### 예외·안정성 테스트
* [ ] `localStorage`가 차단되거나 손상된 데이터가 있어도 에러 없이 기본 상태로 실행되는가?
* [ ] 브라우저 탭 비활성화 후 복귀 시 `dt` 클램핑(`<= 0.05s`)으로 캐릭터가 바닥을 뚫고 떨어지지 않는가?
* [ ] SP 부족 또는 미해제 특수능력 키 입력 시 오작동이나 음수 SP가 발생하지 않는가?
* [ ] `360px` 모바일과 `768px` 이상 PC 화면에서 가로 스크롤 및 UI 겹침 없이 동작하는가?
