(() => {
  'use strict';

  // =========================================================================
  // 1. CONSTANTS & GAME DATA
  // =========================================================================
  const CANVAS_W = 960;
  const CANVAS_H = 540;
  const GROUND_Y = 480;
  const GRAVITY = 1850;
  const MAX_FALL = 820;
  const JUMP_VY = -660;
  const SAVE_KEY = 'megaslash_save_v1';

  const PLATFORMS = [
    { x: 90, y: 365, w: 220, h: 14 },
    { x: 650, y: 365, w: 220, h: 14 },
    { x: 360, y: 255, w: 240, h: 14 }
  ];

  const DIFFICULTY_CONFIG = {
    rookie: {
      id: 'rookie',
      label: 'ROOKIE',
      koLabel: '쉬움',
      playerHp: 140,
      enemyHp: 0.75,
      enemyDmg: 0.70,
      projSpeed: 0.80,
      dropRate: 0.40,
      tpMult: 1.0,
      eliteChance: 0.05
    },
    hunter: {
      id: 'hunter',
      label: 'HUNTER',
      koLabel: '보통',
      playerHp: 100,
      enemyHp: 1.00,
      enemyDmg: 1.00,
      projSpeed: 1.00,
      dropRate: 0.28,
      tpMult: 1.3,
      eliteChance: 0.18
    },
    nightmare: {
      id: 'nightmare',
      label: 'NIGHTMARE',
      koLabel: '어려움',
      playerHp: 80,
      enemyHp: 1.45,
      enemyDmg: 1.50,
      projSpeed: 1.25,
      dropRate: 0.20,
      tpMult: 1.8,
      eliteChance: 0.35
    }
  };

  const SKILL_SLOTS = ['E', 'R', 'A', 'S', 'D', 'F'];

  const SPECIAL_ABILITIES = [
    // --- 전용 패시브 6종 (해금 시 상시 적용) ---
    {
      id: 'airThruster',
      name: '에어 스러스터',
      shortName: '더블점프',
      passive: true,
      type: '전용 패시브',
      costTp: 120,
      spCost: 0,
      cd: 0,
      desc: '공중에서 1회 추가 점프가 가능해져 회피와 공중 콤보가 크게 강화됩니다.'
    },
    {
      id: 'energyReactor',
      name: '에너지 리액터',
      shortName: '리액터',
      passive: true,
      type: '전용 패시브',
      costTp: 140,
      spCost: 0,
      cd: 0,
      desc: '초당 SP 자연 회복 +3.0, 적 타격 시 SP 충전량이 +35% 증가합니다.'
    },
    {
      id: 'nanoRepair',
      name: '나노 리페어',
      shortName: '나노리페어',
      passive: true,
      type: '전용 패시브',
      costTp: 200,
      spCost: 0,
      cd: 0,
      desc: '적 6마리 처치마다 HP +10 회복, 웨이브 클리어 시 HP +15 추가 회복합니다.'
    },
    {
      id: 'comboCore',
      name: '하이퍼 콤보 코어',
      shortName: '콤보코어',
      passive: true,
      type: '전용 패시브',
      costTp: 250,
      spCost: 0,
      cd: 0,
      desc: '콤보 유지 시간 +2.0초, 10콤보마다 모든 공격 피해가 +6% 증가(최대 +30%)합니다.'
    },
    {
      id: 'saberMastery',
      name: '세이버 마스터리',
      shortName: '세이버숙련',
      passive: true,
      type: '전용 패시브',
      costTp: 320,
      spCost: 0,
      cd: 0,
      desc: '세이버 3단 콤보와 공중 회전 베기 피해 +18%, 세이버 공격 쿨타임 -12% 감소.'
    },
    {
      id: 'overloadShield',
      name: '오버로드 실드',
      shortName: '오버로드',
      passive: true,
      type: '전용 패시브',
      costTp: 440,
      spCost: 0,
      cd: 0,
      desc: '최대 HP +30, HP 30% 미만 도달 시 1.5초 무적과 주변 충격파 발동(웨이브당 1회).'
    },
    // --- 액티브 14종 (미장착 시 자동으로 특화 패시브 전환) ---
    {
      id: 'stimpack',
      name: '스팀팩',
      shortName: '스팀팩',
      type: '버프 액티브',
      costTp: 160,
      spCost: 15,
      cd: 7.0,
      desc: 'HP 8%를 소모해 6초간 공속 +55%, 이속 +35%, 치명타 +15%가 폭증합니다.',
      standbyDesc: '상시 공격 속도 +10%, 이동 속도 +8%'
    },
    {
      id: 'whirlwind',
      name: '휠윈드',
      shortName: '휠윈드',
      type: '회전 액티브',
      costTp: 180,
      spCost: 28,
      cd: 3.5,
      desc: '1.3초간 자유롭게 이동하며 주변 모든 적을 고속 세이버 회전으로 난도질합니다.',
      standbyDesc: '세이버·공중 베기 타격 범위 +15%'
    },
    {
      id: 'phantomDash',
      name: '팬텀 대시',
      shortName: '팬텀대시',
      type: '기동 액티브',
      costTp: 220,
      spCost: 25,
      cd: 3.0,
      desc: '무적 상태로 전방을 고속 관통하며 경로상의 모든 적을 강하게 베어냅니다.',
      standbyDesc: '일반 대시 쿨타임 -18% & 대시 무적 +0.08초'
    },
    {
      id: 'blinkStrike',
      name: '블링크 스트라이크',
      shortName: '블링크',
      type: '기동 액티브',
      costTp: 240,
      spCost: 22,
      cd: 3.0,
      desc: '전방 또는 적의 등 뒤로 즉시 무적 순간이동하며 암흑 베기 폭발을 일으킵니다.',
      standbyDesc: '피격 시 12% 확률 회피 & 피격 무적 +0.3초'
    },
    {
      id: 'frozenOrb',
      name: '프로즌 오브',
      shortName: '프로즌오브',
      type: '투사체 액티브',
      costTp: 260,
      spCost: 32,
      cd: 4.5,
      desc: '전방으로 이동하며 사방에 얼음 파편을 난사하고 폭발 시 적을 빙결 경직시킵니다.',
      standbyDesc: '버스터 적중 시 25% 확률로 0.5초 빙결 경직'
    },
    {
      id: 'blessedHammer',
      name: '블레스드 해머',
      shortName: '해머',
      type: '소환 액티브',
      costTp: 300,
      spCost: 30,
      cd: 4.5,
      desc: '나선형 궤도로 회전하며 적을 관통하는 황금빛 빛의 망치 3개를 소환합니다.',
      standbyDesc: '6초마다 빛의 망치 1개 주위 자동 소환'
    },
    {
      id: 'corpseExplosion',
      name: '시체 폭발',
      shortName: '시체폭발',
      type: '연쇄 액티브',
      costTp: 340,
      spCost: 30,
      cd: 4.0,
      desc: '최근 적 처치 지점의 잔해(최대 5개)를 일제히 연쇄 폭파해 광역 피해를 줍니다.',
      standbyDesc: '적 처치 시 30% 확률로 주변 소형 연쇄 폭발'
    },
    {
      id: 'plasmaWave',
      name: '플라즈마 웨이브',
      shortName: '플라즈마',
      type: '투사체 액티브',
      costTp: 360,
      spCost: 35,
      cd: 4.0,
      desc: '지면을 따라 전방 전체로 관통하는 고압 전기 검기를 발사해 적을 경직시킵니다.',
      standbyDesc: '세이버 3타 적중 시 적 0.35초 감전 경직'
    },
    {
      id: 'psiStorm',
      name: '사이오닉 스톰',
      shortName: '사이스톰',
      type: '장판 액티브',
      costTp: 380,
      spCost: 40,
      cd: 5.5,
      desc: '적 밀집 구역에 2.4초간 푸른 번개 폭풍을 소환해 지속 감전 피해를 입힙니다.',
      standbyDesc: '모든 액티브 특수기술 피해 +15%'
    },
    {
      id: 'meteor',
      name: '메테오',
      shortName: '메테오',
      type: '폭격 액티브',
      costTp: 480,
      spCost: 45,
      cd: 6.0,
      desc: '목표 지점에 거대 운석이 낙하해 대폭발과 3.5초간 지속 화염 지대를 남깁니다.',
      standbyDesc: '5초마다 공격 적중 시 화염 폭발 추가 피해 +12'
    },
    {
      id: 'gigaDrop',
      name: '기가 드롭',
      shortName: '기가드롭',
      type: '공중 액티브',
      costTp: 500,
      spCost: 40,
      cd: 5.0,
      desc: '공중에서 수직 급강하해 착지 충격파로 주변 적을 띄우고 큰 피해를 줍니다.',
      standbyDesc: '공중 공격 피해 +20%'
    },
    {
      id: 'flashBeam',
      name: '섬광',
      shortName: '섬광',
      type: '광선 액티브',
      costTp: 540,
      spCost: 55,
      cd: 7.5,
      desc: '짧은 무적 차징 후 화면 끝까지 관통하는 초대형 황금빛 섬광 광선을 발사합니다.',
      standbyDesc: '버스터(총알) 피해 +30% & 탄속 +20%'
    },
    {
      id: 'gigaNova',
      name: '오버클럭 노바',
      shortName: '노바',
      type: '궁극기',
      costTp: 750,
      spCost: 100,
      cd: 12.0,
      desc: '2초 무적과 함께 화면 전체 적에게 4연속 에너지 폭발을 일으킵니다.',
      standbyDesc: '모든 액티브 특수기술 쿨타임 -12%'
    },
    {
      id: 'nuclearLaunch',
      name: '핵미사일 투하',
      shortName: '핵미사일',
      type: '궁극기',
      costTp: 850,
      spCost: 100,
      cd: 14.0,
      desc: '레이저 조준 경고 후 전 화면 초대형 핵폭발 충격파와 방사능 화염을 일으킵니다.',
      standbyDesc: '보스·엘리트 대상 피해 +20% & 획득 TP +15%'
    }
  ];

  const UPGRADE_PARTS = [
    {
      id: 'scanner',
      slot: 'head',
      name: '타겟 스캐너',
      accent: '#fbbf24',
      levels: [
        '치명타 확률 +12%',
        '치명타 확률 +22%',
        '치명타 확률 +32%, 치명타 피해 ×1.8'
      ]
    },
    {
      id: 'magnet',
      slot: 'head',
      name: '스크랩 마그넷',
      accent: '#38bdf8',
      levels: [
        '아이템 자석 흡수 & TP +15%',
        '자석 범위 확대 & TP +30%',
        '전 화면 자석 흡수 & TP +50%'
      ]
    },
    {
      id: 'ceramic',
      slot: 'body',
      name: '세라믹 아머',
      accent: '#4ade80',
      levels: [
        '최대 HP +25, 피격 피해 -10%',
        '최대 HP +50, 피격 피해 -20%',
        '최대 HP +80, 피격 피해 -30%'
      ]
    },
    {
      id: 'reactive',
      slot: 'body',
      name: '리액티브 실드',
      accent: '#a78bfa',
      levels: [
        '피격 시 주변 적 넉백 충격파',
        '충격파 쿨타임 6초 & 반사 피해 강화',
        '쿨타임 4초 & 1회 방어막 자동 재생'
      ]
    },
    {
      id: 'plasmaBlade',
      slot: 'arm',
      name: '플라즈마 블레이드',
      accent: '#22d3ee',
      levels: [
        '세이버 공격력 +20%, 사거리 +15%',
        '세이버 공격력 +40%, 사거리 +25%',
        '세이버 공격력 +65%, 3타 시 검기 발사'
      ]
    },
    {
      id: 'rapidBuster',
      slot: 'arm',
      name: '래피드 버스터',
      accent: '#f97316',
      levels: [
        '버스터 연사 속도 +25%',
        '버스터 2연발 사격',
        '고위력 관통 차지 탄막 발사'
      ]
    },
    {
      id: 'booster',
      slot: 'foot',
      name: '부스터 그리브',
      accent: '#fb7185',
      levels: [
        '이동 속도 +15%, 대시 쿨타임 -20%',
        '이동 속도 +25%, 대시 쿨타임 -35%',
        '대시 경로에 지속 화염 장판 생성'
      ]
    },
    {
      id: 'shockBoots',
      slot: 'foot',
      name: '쇼크 부츠',
      accent: '#fde047',
      levels: [
        '점프 높이 +10%, 착지 소형 충격파',
        '착지 충격파 범위·피해 대폭 강화',
        '공중 공격 피해 +40% & 강화 충격파'
      ]
    }
  ];

  const SECTORS = [
    {
      id: 1,
      name: 'NEO FACTORY',
      bgTop: '#081427',
      bgBottom: '#0c1f3a',
      gridColor: 'rgba(56, 189, 248, 0.14)',
      platColor: '#38bdf8',
      waves: [
        { spawns: [{ type: 'metguard', count: 4 }, { type: 'hoverdrone', count: 2 }], interval: 1.15 },
        { spawns: [{ type: 'metguard', count: 3 }, { type: 'bladerunner', count: 3 }, { type: 'hoverdrone', count: 2 }], interval: 1.05 },
        { boss: 'guardCrusher', bossName: 'GUARD CRUSHER', spawns: [{ type: 'metguard', count: 2 }], interval: 3.5 }
      ]
    },
    {
      id: 2,
      name: 'CYBER TOWER',
      bgTop: '#160d2c',
      bgBottom: '#211342',
      gridColor: 'rgba(167, 139, 250, 0.14)',
      platColor: '#a78bfa',
      waves: [
        { spawns: [{ type: 'bladerunner', count: 4 }, { type: 'hoverdrone', count: 3 }, { type: 'heavycannon', count: 2 }], interval: 0.98 },
        { spawns: [{ type: 'metguard', count: 3 }, { type: 'bladerunner', count: 4 }, { type: 'heavycannon', count: 3 }], interval: 0.92 },
        { boss: 'stormTurret', bossName: 'STORM TURRET', spawns: [{ type: 'hoverdrone', count: 2 }], interval: 4.0 }
      ]
    },
    {
      id: 3,
      name: 'CORE DOME',
      bgTop: '#240a16',
      bgBottom: '#330f1e',
      gridColor: 'rgba(251, 113, 133, 0.14)',
      platColor: '#fb7185',
      waves: [
        { spawns: [{ type: 'bladerunner', count: 5 }, { type: 'heavycannon', count: 3 }, { type: 'hoverdrone', count: 4 }, { type: 'metguard', count: 2 }], interval: 0.85 },
        { boss: 'sigmaBlade', bossName: 'SIGMA BLADE', spawns: [], interval: 4.0 }
      ]
    }
  ];

  // =========================================================================
  // 2. RETRO WEB AUDIO SYNTH
  // =========================================================================
  class SoundFX {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }

    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, endFreq, duration, type = 'square', gainVal = 0.08, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    }

    jump() { this.tone(260, 620, 0.11, 'square', 0.06); }
    dash() { this.tone(420, 140, 0.12, 'sawtooth', 0.07); }
    slash(step = 1) {
      const base = step === 3 ? 520 : step === 2 ? 430 : 350;
      this.tone(base, 110, step === 3 ? 0.16 : 0.11, 'sawtooth', 0.08);
    }
    buster() { this.tone(760, 320, 0.08, 'square', 0.05); }
    hit(crit = false) {
      this.tone(crit ? 680 : 210, crit ? 190 : 80, crit ? 0.13 : 0.08, crit ? 'sawtooth' : 'triangle', crit ? 0.1 : 0.08);
    }
    clang() { this.tone(980, 740, 0.07, 'square', 0.06); }
    hurt() { this.tone(170, 55, 0.22, 'sawtooth', 0.11); }
    pickup() {
      this.tone(520, 780, 0.07, 'square', 0.06, 0);
      this.tone(780, 1040, 0.09, 'square', 0.06, 0.06);
    }
    unlock() {
      this.tone(440, 440, 0.08, 'square', 0.07, 0);
      this.tone(554, 554, 0.08, 'square', 0.07, 0.08);
      this.tone(659, 880, 0.18, 'square', 0.08, 0.16);
    }
    skill() { this.tone(300, 920, 0.22, 'sawtooth', 0.09); }
    nova() {
      this.tone(180, 60, 0.45, 'sawtooth', 0.13, 0);
      this.tone(640, 220, 0.35, 'square', 0.08, 0.08);
    }
    warning() {
      this.tone(520, 380, 0.18, 'sawtooth', 0.09, 0);
      this.tone(520, 380, 0.18, 'sawtooth', 0.09, 0.26);
    }
    victory() {
      [523, 659, 784, 1046].forEach((n, i) => this.tone(n, n, 0.14, 'square', 0.07, i * 0.11));
    }
    defeat() {
      [330, 294, 247, 196].forEach((n, i) => this.tone(n, n * 0.9, 0.18, 'sawtooth', 0.07, i * 0.13));
    }
  }

  // =========================================================================
  // 3. PERSISTENT STORAGE (localStorage with safe fallback)
  // =========================================================================
  function createDefaultSave() {
    const unlocks = {};
    SPECIAL_ABILITIES.forEach((ab) => { unlocks[ab.id] = false; });
    return {
      tp: 0,
      totalTpEarned: 0,
      unlocks,
      equippedSlots: { E: null, R: null, A: null, S: null, D: null, F: null },
      bestRecords: {
        rookie: { cleared: false, bestScore: 0, bestTimeSec: null },
        hunter: { cleared: false, bestScore: 0, bestTimeSec: null },
        nightmare: { cleared: false, bestScore: 0, bestTimeSec: null }
      }
    };
  }

  class ProgressStore {
    constructor() {
      this.data = this.load();
    }

    load() {
      const def = createDefaultSave();
      try {
        const raw = window.localStorage.getItem(SAVE_KEY);
        if (!raw) return def;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return def;
        const unlocks = { ...def.unlocks, ...(parsed.unlocks || {}) };
        if (parsed.unlocks?.yamatoCannon) {
          unlocks.flashBeam = true;
          delete unlocks.yamatoCannon;
        }
        const equippedSlots = { ...def.equippedSlots, ...(parsed.equippedSlots || {}) };
        // Sanitize slots & migrate renamed skill IDs
        SKILL_SLOTS.forEach((slot) => {
          if (equippedSlots[slot] === 'yamatoCannon') equippedSlots[slot] = 'flashBeam';
          const id = equippedSlots[slot];
          if (id && !unlocks[id]) equippedSlots[slot] = null;
        });
        const hasAnyEquipped = SKILL_SLOTS.some((s) => equippedSlots[s]);
        if (!hasAnyEquipped) {
          SPECIAL_ABILITIES.filter((ab) => !ab.passive && unlocks[ab.id]).forEach((ab) => {
            const emptySlot = SKILL_SLOTS.find((s) => !equippedSlots[s]);
            if (emptySlot) equippedSlots[emptySlot] = ab.id;
          });
        }
        return {
          tp: Number.isFinite(parsed.tp) && parsed.tp >= 0 ? Math.floor(parsed.tp) : 0,
          totalTpEarned: Number.isFinite(parsed.totalTpEarned) && parsed.totalTpEarned >= 0 ? Math.floor(parsed.totalTpEarned) : 0,
          unlocks,
          equippedSlots,
          bestRecords: {
            rookie: { ...def.bestRecords.rookie, ...(parsed.bestRecords?.rookie || {}) },
            hunter: { ...def.bestRecords.hunter, ...(parsed.bestRecords?.hunter || {}) },
            nightmare: { ...def.bestRecords.nightmare, ...(parsed.bestRecords?.nightmare || {}) }
          }
        };
      } catch {
        return def;
      }
    }

    save() {
      try {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      } catch {
        // Ignore storage quota or private mode blocks safely
      }
    }

    addTp(amount) {
      if (amount <= 0) return;
      this.data.tp += amount;
      this.data.totalTpEarned += amount;
      this.save();
    }

    unlockAbility(id) {
      const ab = SPECIAL_ABILITIES.find((a) => a.id === id);
      if (!ab || this.data.unlocks[id]) return false;
      if (this.data.tp < ab.costTp) return false;
      this.data.tp -= ab.costTp;
      this.data.unlocks[id] = true;
      if (!ab.passive) {
        const emptySlot = SKILL_SLOTS.find((s) => !this.data.equippedSlots[s]);
        if (emptySlot) this.data.equippedSlots[emptySlot] = id;
      }
      this.save();
      return true;
    }

    getSlotForAbility(id) {
      return SKILL_SLOTS.find((s) => this.data.equippedSlots[s] === id) || null;
    }

    equipSlot(slotKey, abilityId) {
      if (!SKILL_SLOTS.includes(slotKey)) return;
      if (!this.data.unlocks[abilityId]) return;
      const currentSlot = this.getSlotForAbility(abilityId);
      if (currentSlot === slotKey) {
        this.data.equippedSlots[slotKey] = null;
      } else {
        const prevInTarget = this.data.equippedSlots[slotKey];
        if (currentSlot) {
          this.data.equippedSlots[currentSlot] = prevInTarget || null;
        }
        this.data.equippedSlots[slotKey] = abilityId;
      }
      this.save();
    }

    recordRun(diffId, cleared, score, timeSec) {
      const rec = this.data.bestRecords[diffId];
      if (!rec) return;
      if (score > rec.bestScore) rec.bestScore = score;
      if (cleared) {
        rec.cleared = true;
        if (rec.bestTimeSec === null || timeSec < rec.bestTimeSec) {
          rec.bestTimeSec = Math.round(timeSec);
        }
      }
      this.save();
    }

    reset() {
      this.data = createDefaultSave();
      this.save();
    }
  }

  // =========================================================================
  // 4. INPUT MANAGER (Keyboard + Multi-touch)
  // =========================================================================
  class InputManager {
    constructor() {
      this.held = new Set();
      this.pressed = new Set();
      this.released = new Set();
      this.bindKeyboard();
      this.bindTouch();
    }

    mapKey(code) {
      switch (code) {
        case 'ArrowLeft': return 'left';
        case 'ArrowRight': return 'right';
        case 'ArrowDown': return 'down';
        case 'Space': case 'ArrowUp': return 'jump';
        case 'ShiftLeft': case 'ShiftRight': case 'KeyC': return 'dash';
        case 'KeyQ': case 'KeyX': return 'buster';
        case 'KeyW': case 'KeyZ': return 'saber';
        case 'KeyE': return 'skillE';
        case 'KeyR': return 'skillR';
        case 'KeyA': return 'skillA';
        case 'KeyS': return 'skillS';
        case 'KeyD': return 'skillD';
        case 'KeyF': return 'skillF';
        case 'Escape': case 'KeyP': return 'pause';
        default: return null;
      }
    }

    pressAction(action) {
      if (!this.held.has(action)) {
        this.pressed.add(action);
      }
      this.held.add(action);
    }

    releaseAction(action) {
      if (this.held.has(action)) {
        this.released.add(action);
      }
      this.held.delete(action);
    }

    bindKeyboard() {
      window.addEventListener('keydown', (e) => {
        const tag = e.target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        const action = this.mapKey(e.code);
        if (!action) return;
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        this.pressAction(action);
      }, { passive: false });

      window.addEventListener('keyup', (e) => {
        const tag = e.target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        const action = this.mapKey(e.code);
        if (!action) return;
        this.releaseAction(action);
      });

      window.addEventListener('blur', () => {
        this.held.clear();
        this.pressed.clear();
        this.released.clear();
      });
    }

    bindTouch() {
      const buttons = document.querySelectorAll('#touchControls [data-action]');
      buttons.forEach((btn) => {
        const action = btn.dataset.action;
        const start = (e) => {
          e.preventDefault();
          btn.classList.add('is-active');
          this.pressAction(action);
        };
        const end = (e) => {
          e.preventDefault();
          btn.classList.remove('is-active');
          this.releaseAction(action);
        };
        btn.addEventListener('touchstart', start, { passive: false });
        btn.addEventListener('touchend', end, { passive: false });
        btn.addEventListener('touchcancel', end, { passive: false });
        btn.addEventListener('mousedown', start);
        btn.addEventListener('mouseup', end);
        btn.addEventListener('mouseleave', end);
      });
    }

    isHeld(a) { return this.held.has(a); }
    wasPressed(a) { return this.pressed.has(a); }
    wasReleased(a) { return this.released.has(a); }
    endFrame() {
      this.pressed.clear();
      this.released.clear();
    }
  }

  // =========================================================================
  // 5. UTILS
  // =========================================================================
  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  // =========================================================================
  // 6. MAIN GAME ENGINE
  // =========================================================================
  class GameEngine {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.sfx = new SoundFX();
      this.store = new ProgressStore();
      this.input = new InputManager();

      this.state = 'TITLE'; // TITLE, TECH_LAB, PLAYING, UPGRADE_PICK, PAUSED, RESULT
      this.labReturnState = 'TITLE';
      this.labFilter = 'all';
      this.selectedDiff = 'hunter';
      this.diff = DIFFICULTY_CONFIG.hunter;

      this.nextId = 1;
      this.lastFrameTime = 0;
      this.hudSyncTimer = 0;
      this.bgScroll = 0;
      this.hitstopTimer = 0;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.warningTimer = 0;
      this.warningText = '';
      this.flashAlpha = 0;

      // Run state
      this.runTime = 0;
      this.score = 0;
      this.runTp = 0;
      this.isSavingScore = false;
      this.scoreHandled = false;
      this.scoreRunId = 0;
      this.saveScoreFn = null;
      this.combo = 0;
      this.maxCombo = 0;
      this.comboTimer = 0;
      this.sectorIdx = 0;
      this.waveIdx = 0;
      this.spawnQueue = [];
      this.spawnTimer = 0;
      this.capsuleTimer = 7;
      this.bossPending = null;
      this.waveClearDelay = 0;
      this.upgradeChoices = [];

      // Entities
      this.player = null;
      this.enemies = [];
      this.projectiles = [];
      this.hitboxes = [];
      this.items = [];
      this.capsules = [];
      this.particles = [];
      this.floatTexts = [];
      this.afterimages = [];
      this.hazards = []; // flame puddles, psiStorm, meteorFall, flashBeam, nukeTarget
      this.novaPulses = [];
      this.hammers = [];
      this.corpses = [];

      this.cacheDom();
      this.bindUiEvents();
      this.refreshTitleUi();
      this.refreshHudDom();

      requestAnimationFrame((t) => this.loop(t));
    }

    cacheDom() {
      this.el = {
        hudWave: document.getElementById('hudWave'),
        hudDiff: document.getElementById('hudDiff'),
        hudTp: document.getElementById('hudTp'),
        btnSfx: document.getElementById('btnSfx'),
        btnPause: document.getElementById('btnPause'),
        overlayTitle: document.getElementById('overlayTitle'),
        overlayLab: document.getElementById('overlayLab'),
        overlayUpgrade: document.getElementById('overlayUpgrade'),
        overlayPause: document.getElementById('overlayPause'),
        overlayResult: document.getElementById('overlayResult'),
        titleTp: document.getElementById('titleTp'),
        titleUnlockCount: document.getElementById('titleUnlockCount'),
        clearRookie: document.getElementById('clearRookie'),
        clearHunter: document.getElementById('clearHunter'),
        clearNightmare: document.getElementById('clearNightmare'),
        btnStart: document.getElementById('btnStart'),
        btnOpenLab: document.getElementById('btnOpenLab'),
        labTp: document.getElementById('labTp'),
        labLoadout: document.getElementById('labLoadout'),
        labFilters: document.getElementById('labFilters'),
        labGrid: document.getElementById('labGrid'),
        btnResetSave: document.getElementById('btnResetSave'),
        btnCloseLab: document.getElementById('btnCloseLab'),
        upgradeSub: document.getElementById('upgradeSub'),
        upgradeTp: document.getElementById('upgradeTp'),
        upgradeGrid: document.getElementById('upgradeGrid'),
        btnUpgradeLab: document.getElementById('btnUpgradeLab'),
        btnResume: document.getElementById('btnResume'),
        btnPauseLab: document.getElementById('btnPauseLab'),
        btnRestart: document.getElementById('btnRestart'),
        btnBackTitle: document.getElementById('btnBackTitle'),
        resultKicker: document.getElementById('resultKicker'),
        resultTitle: document.getElementById('resultTitle'),
        resultDesc: document.getElementById('resultDesc'),
        resultStats: document.getElementById('resultStats'),
        resultTp: document.getElementById('resultTp'),
        nicknameInput: document.getElementById('nicknameInput'),
        btnSaveScore: document.getElementById('btnSaveScore'),
        btnSkipSave: document.getElementById('btnSkipSave'),
        scoreSaveStatus: document.getElementById('scoreSaveStatus'),
        btnRetry: document.getElementById('btnRetry'),
        btnResultLab: document.getElementById('btnResultLab'),
        btnResultTitle: document.getElementById('btnResultTitle'),
        partsHud: document.getElementById('partsHud'),
        skillsHud: document.getElementById('skillsHud'),
        diffCards: document.querySelectorAll('.diff-card'),
        touchSkills: {
          E: document.getElementById('touchSkillE'),
          R: document.getElementById('touchSkillR'),
          A: document.getElementById('touchSkillA'),
          S: document.getElementById('touchSkillS'),
          D: document.getElementById('touchSkillD'),
          F: document.getElementById('touchSkillF')
        }
      };
    }

    bindUiEvents() {
      this.el.diffCards.forEach((card) => {
        card.addEventListener('click', () => {
          this.selectedDiff = card.dataset.diff;
          this.diff = DIFFICULTY_CONFIG[this.selectedDiff];
          this.el.diffCards.forEach((c) => {
            const sel = c === card;
            c.classList.toggle('is-selected', sel);
            c.setAttribute('aria-checked', String(sel));
          });
          this.el.hudDiff.textContent = this.diff.label;
          this.sfx.tone(540, 680, 0.06, 'square', 0.05);
        });
      });

      this.el.btnStart.addEventListener('click', () => this.startNewRun());
      this.el.btnOpenLab.addEventListener('click', () => this.openLab('TITLE'));
      this.el.btnUpgradeLab.addEventListener('click', () => this.openLab('UPGRADE_PICK'));
      this.el.btnPauseLab.addEventListener('click', () => this.openLab('PAUSED'));
      this.el.btnResultLab.addEventListener('click', () => this.openLab('RESULT'));
      this.el.btnCloseLab.addEventListener('click', () => this.closeLab());

      this.el.labFilters.querySelectorAll('.filter-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          this.labFilter = tab.dataset.filter;
          this.el.labFilters.querySelectorAll('.filter-tab').forEach((t) => {
            t.classList.toggle('is-active', t === tab);
          });
          this.renderLabUi();
        });
      });

      this.el.btnResetSave.addEventListener('click', () => {
        if (window.confirm('보유 테크 포인트와 해제한 특수능력을 모두 초기화할까요?')) {
          this.store.reset();
          if (this.player) this.syncPlayerUnlocks();
          this.renderLabUi();
          this.refreshTitleUi();
          this.refreshHudDom();
        }
      });

      this.el.btnSfx.addEventListener('click', () => {
        this.sfx.enabled = !this.sfx.enabled;
        this.el.btnSfx.textContent = this.sfx.enabled ? 'SFX ON' : 'SFX OFF';
        this.el.btnSfx.setAttribute('aria-pressed', String(this.sfx.enabled));
      });

      this.el.btnPause.addEventListener('click', () => {
        if (this.state === 'PLAYING') this.setState('PAUSED');
        else if (this.state === 'PAUSED') this.setState('PLAYING');
      });

      this.el.btnResume.addEventListener('click', () => this.setState('PLAYING'));
      this.el.btnRestart.addEventListener('click', () => this.startNewRun());
      this.el.btnBackTitle.addEventListener('click', () => this.goToTitle());
      this.el.btnRetry.addEventListener('click', () => this.startNewRun());
      this.el.btnResultTitle.addEventListener('click', () => this.goToTitle());
      this.el.btnSaveScore.addEventListener('click', () => this.handleSaveScore());
      this.el.btnSkipSave.addEventListener('click', () => this.handleSkipSave());
      this.el.nicknameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault();
          this.handleSaveScore();
        }
      });
    }

    getMegaslashScore() {
      return Math.min(1000000, Math.max(0, Math.floor(this.score)));
    }

    getSaveErrorMessage(err) {
      if (window.location.protocol === 'file:') {
        return '로컬 HTTP 서버 환경에서 점수를 저장할 수 있습니다.';
      }
      return err?.message || '점수 저장에 실패했습니다. 다시 시도해 주세요.';
    }

    resetScoreSaveUI() {
      this.isSavingScore = false;
      this.scoreHandled = false;
      this.el.nicknameInput.disabled = false;
      this.el.btnSaveScore.disabled = false;
      this.el.btnSaveScore.textContent = '점수 저장';
      this.el.btnSkipSave.disabled = false;
      this.el.scoreSaveStatus.textContent = '';
      this.el.scoreSaveStatus.className = 'score-save-status';
    }

    async handleSaveScore() {
      if (this.state !== 'RESULT' || this.isSavingScore || this.scoreHandled) return;

      const nickname = this.el.nicknameInput.value.trim();
      if (!nickname || nickname.length > 20) {
        this.el.scoreSaveStatus.textContent = '별명을 1~20자로 입력하세요.';
        this.el.scoreSaveStatus.className = 'score-save-status is-error';
        this.el.nicknameInput.focus();
        return;
      }

      const currentRunId = this.scoreRunId;
      const finalScore = this.getMegaslashScore();
      this.isSavingScore = true;
      this.el.nicknameInput.disabled = true;
      this.el.btnSaveScore.disabled = true;
      this.el.btnSkipSave.disabled = true;
      this.el.btnSaveScore.textContent = '저장 중...';
      this.el.scoreSaveStatus.textContent = '점수를 저장하는 중입니다...';
      this.el.scoreSaveStatus.className = 'score-save-status';

      try {
        if (!this.saveScoreFn) {
          const mod = await import('../../lib/scores.js');
          this.saveScoreFn = mod.saveScore;
        }
        await this.saveScoreFn(nickname, 'megaslash', finalScore);
        if (currentRunId !== this.scoreRunId) return;
        this.scoreHandled = true;
        this.el.btnSaveScore.textContent = '저장 완료';
        this.el.scoreSaveStatus.textContent = '점수가 저장되었습니다!';
        this.el.scoreSaveStatus.className = 'score-save-status is-success';
      } catch (err) {
        if (currentRunId !== this.scoreRunId) return;
        this.el.nicknameInput.disabled = false;
        this.el.btnSaveScore.disabled = false;
        this.el.btnSkipSave.disabled = false;
        this.el.btnSaveScore.textContent = '점수 저장';
        this.el.scoreSaveStatus.textContent = this.getSaveErrorMessage(err);
        this.el.scoreSaveStatus.className = 'score-save-status is-error';
      } finally {
        if (currentRunId === this.scoreRunId) {
          this.isSavingScore = false;
        }
      }
    }

    handleSkipSave() {
      if (this.state !== 'RESULT' || this.isSavingScore || this.scoreHandled) return;
      this.scoreHandled = true;
      this.el.nicknameInput.disabled = true;
      this.el.btnSaveScore.disabled = true;
      this.el.btnSkipSave.disabled = true;
      this.el.scoreSaveStatus.textContent = '점수를 저장하지 않았습니다.';
      this.el.scoreSaveStatus.className = 'score-save-status';
    }

    setState(newState) {
      this.state = newState;
      this.el.overlayTitle.classList.toggle('is-visible', newState === 'TITLE');
      this.el.overlayLab.classList.toggle('is-visible', newState === 'TECH_LAB');
      this.el.overlayUpgrade.classList.toggle('is-visible', newState === 'UPGRADE_PICK');
      this.el.overlayPause.classList.toggle('is-visible', newState === 'PAUSED');
      this.el.overlayResult.classList.toggle('is-visible', newState === 'RESULT');

      this.el.btnPause.disabled = !(newState === 'PLAYING' || newState === 'PAUSED');
      this.el.btnPause.textContent = newState === 'PAUSED' ? '재개' : '일시정지';
    }

    goToTitle() {
      this.scoreRunId += 1;
      this.resetScoreSaveUI();
      this.refreshTitleUi();
      this.setState('TITLE');
    }

    openLab(returnState) {
      this.labReturnState = returnState;
      this.renderLabUi();
      this.setState('TECH_LAB');
    }

    closeLab() {
      if (this.player) this.syncPlayerUnlocks();
      this.refreshTitleUi();
      this.refreshHudDom();
      if (this.labReturnState === 'UPGRADE_PICK') {
        this.el.upgradeTp.textContent = String(this.store.data.tp);
      } else if (this.labReturnState === 'RESULT') {
        this.el.resultTp.textContent = String(this.store.data.tp);
      }
      this.setState(this.labReturnState);
    }

    refreshTitleUi() {
      const d = this.store.data;
      this.el.titleTp.textContent = String(d.tp);
      this.el.hudTp.textContent = String(d.tp);
      const count = Object.values(d.unlocks).filter(Boolean).length;
      this.el.titleUnlockCount.textContent = `${count} / ${SPECIAL_ABILITIES.length}`;
      this.el.clearRookie.textContent = d.bestRecords.rookie.cleared ? '★CLEAR' : '';
      this.el.clearHunter.textContent = d.bestRecords.hunter.cleared ? '★CLEAR' : '';
      this.el.clearNightmare.textContent = d.bestRecords.nightmare.cleared ? '★CLEAR' : '';
    }

    renderLabUi() {
      const d = this.store.data;
      this.el.labTp.textContent = String(d.tp);

      // Render 6-slot loadout bar
      this.el.labLoadout.innerHTML = SKILL_SLOTS.map((slotKey) => {
        const abId = d.equippedSlots[slotKey];
        const ab = abId ? SPECIAL_ABILITIES.find((a) => a.id === abId) : null;
        return `
          <div class="loadout-slot${ab ? ' is-filled' : ''}">
            <span class="loadout-key">${slotKey} 키</span>
            <span class="loadout-name">${ab ? ab.shortName : '비어 있음'}</span>
          </div>
        `;
      }).join('');

      this.el.labGrid.innerHTML = '';
      const filtered = SPECIAL_ABILITIES.filter((ab) => {
        if (this.labFilter === 'passive') return Boolean(ab.passive);
        if (this.labFilter === 'active') return !ab.passive;
        if (this.labFilter === 'standby') return !ab.passive && Boolean(d.unlocks[ab.id]) && !this.store.getSlotForAbility(ab.id);
        return true;
      });

      if (filtered.length === 0) {
        this.el.labGrid.innerHTML = '<div class="modal-sub" style="grid-column:1/-1;text-align:center;padding:24px 0;">현재 대기 패시브로 전환된 미장착 스킬이 없습니다. 해금한 액티브 스킬의 장착을 해제하면 패시브로 자동 전환됩니다.</div>';
        return;
      }

      filtered.forEach((ab) => {
        const unlocked = Boolean(d.unlocks[ab.id]);
        const canAfford = d.tp >= ab.costTp;
        const boundSlot = this.store.getSlotForAbility(ab.id);
        const isStandby = !ab.passive && unlocked && !boundSlot;
        const badgeCls = ab.passive ? 'lab-badge-passive' : (isStandby ? 'lab-badge-standby' : 'lab-badge-active');
        const badgeText = ab.passive ? '패시브' : (isStandby ? '✦ 대기 패시브' : (boundSlot ? `${boundSlot} 장착` : '액티브'));

        const card = document.createElement('div');
        card.className = `lab-card${unlocked ? ' is-unlocked' : ''}`;
        card.innerHTML = `
          <div>
            <div class="lab-card-top">
              <span class="lab-name">${ab.name}</span>
              <span class="lab-key ${badgeCls}">${badgeText}</span>
            </div>
            <div class="lab-meta">${ab.type}${ab.spCost > 0 ? ` · SP ${ab.spCost} · 쿨 ${ab.cd}s` : ' · 상시 적용'}</div>
            <p class="lab-desc">${ab.desc}</p>
            ${ab.standbyDesc ? `<p class="lab-standby-note${isStandby ? ' is-active-standby' : ''}">${isStandby ? '✦ 패시브 활성 중: ' : '미장착 시 패시브: '}${ab.standbyDesc}</p>` : ''}
          </div>
        `;

        if (!unlocked) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'lab-btn btn-secondary';
          btn.disabled = !canAfford;
          btn.textContent = `${ab.costTp} TP로 해제`;
          if (canAfford) {
            btn.addEventListener('click', () => {
              if (this.store.unlockAbility(ab.id)) {
                this.sfx.unlock();
                if (this.player) this.syncPlayerUnlocks();
                this.renderLabUi();
                this.refreshTitleUi();
                this.refreshHudDom();
              }
            });
          }
          card.appendChild(btn);
        } else if (ab.passive) {
          const done = document.createElement('button');
          done.type = 'button';
          done.className = 'lab-btn is-done';
          done.disabled = true;
          done.textContent = '✓ 패시브 상시 적용';
          card.appendChild(done);
        } else {
          const row = document.createElement('div');
          row.className = 'slot-assign-row';
          SKILL_SLOTS.forEach((slotKey) => {
            const sBtn = document.createElement('button');
            sBtn.type = 'button';
            sBtn.className = `slot-assign-btn${boundSlot === slotKey ? ' is-bound' : ''}`;
            sBtn.textContent = slotKey;
            sBtn.title = `${slotKey} 키 슬롯에 장착/해제`;
            sBtn.addEventListener('click', () => {
              this.store.equipSlot(slotKey, ab.id);
              this.sfx.tone(620, 820, 0.06, 'square', 0.05);
              this.renderLabUi();
              this.refreshHudDom();
            });
            row.appendChild(sBtn);
          });
          card.appendChild(row);
        }

        this.el.labGrid.appendChild(card);
      });
    }

    // =========================================================================
    // 7. RUN INITIALIZATION & WAVE MANAGEMENT
    // =========================================================================
    startNewRun() {
      this.scoreRunId += 1;
      this.resetScoreSaveUI();
      this.diff = DIFFICULTY_CONFIG[this.selectedDiff];
      this.runTime = 0;
      this.score = 0;
      this.runTp = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.comboTimer = 0;
      this.sectorIdx = 0;
      this.waveIdx = 0;
      this.hitstopTimer = 0;
      this.shakeTimer = 0;
      this.warningTimer = 0;
      this.flashAlpha = 0;
      this.waveClearDelay = 0;

      this.enemies = [];
      this.projectiles = [];
      this.hitboxes = [];
      this.items = [];
      this.capsules = [];
      this.particles = [];
      this.floatTexts = [];
      this.afterimages = [];
      this.hazards = [];
      this.novaPulses = [];
      this.hammers = [];
      this.corpses = [];

      const skillCds = {};
      SPECIAL_ABILITIES.forEach((ab) => { if (!ab.passive) skillCds[ab.id] = 0; });

      this.player = {
        x: 160,
        y: GROUND_Y - 46,
        w: 34,
        h: 46,
        vx: 0,
        vy: 0,
        facing: 1,
        hp: this.diff.playerHp,
        baseMaxHp: this.diff.playerHp,
        maxHp: this.diff.playerHp,
        sp: 50,
        maxSp: 100,
        onGround: true,
        onWall: 0,
        coyoteTimer: 0,
        jumpBuffer: 0,
        dropThroughTimer: 0,
        jumpsUsed: 0,
        maxJumps: 1,
        invulnTimer: 0,
        dashTimer: 0,
        dashCd: 0,
        dashFlameAccum: 0,
        phantomTimer: 0,
        gigaDropping: false,
        whirlwindTimer: 0,
        whirlwindTick: 0,
        stimTimer: 0,
        flashChargeTimer: 0,
        autoHammerTimer: 5.5,
        meteorProcCd: 0,
        killCount: 0,
        overloadUsedWave: false,
        comboStep: 0,
        comboWindow: 0,
        attackTimer: 0,
        attackCd: 0,
        busterCd: 0,
        overdriveTimer: 0,
        reactiveCd: 0,
        shieldReady: false,
        shieldRegenTimer: 0,
        parts: { head: null, body: null, arm: null, foot: null },
        skillCds,
        animTime: 0
      };

      this.syncPlayerUnlocks();
      this.startWave(0, 0);
      this.setState('PLAYING');
      this.refreshHudDom();
      this.sfx.unlock();
    }

    syncPlayerUnlocks() {
      if (!this.player) return;
      const p = this.player;
      p.maxJumps = this.hasPassive('airThruster') ? 2 : 1;
      const cerLv = this.getPartLevel('ceramic');
      const hpPartBonus = cerLv === 1 ? 25 : cerLv === 2 ? 50 : cerLv >= 3 ? 80 : 0;
      const overloadBonus = this.hasPassive('overloadShield') ? 30 : 0;
      const newMax = p.baseMaxHp + hpPartBonus + overloadBonus;
      if (newMax > p.maxHp) p.hp += (newMax - p.maxHp);
      p.maxHp = newMax;
      p.hp = Math.min(p.hp, p.maxHp);
    }

    hasPassive(id) {
      return Boolean(this.store.data.unlocks[id]);
    }

    isStandby(id) {
      return Boolean(this.store.data.unlocks[id] && !this.store.getSlotForAbility(id));
    }

    getSkillCd(baseCd) {
      return baseCd * (this.isStandby('gigaNova') ? 0.88 : 1);
    }

    getSkillDmg(baseDmg) {
      return Math.round(baseDmg * (this.isStandby('psiStorm') ? 1.15 : 1));
    }

    getPartLevel(partId) {
      if (!this.player) return 0;
      for (const slot of ['head', 'body', 'arm', 'foot']) {
        const eq = this.player.parts[slot];
        if (eq && eq.id === partId) return eq.level;
      }
      return 0;
    }

    startWave(sIdx, wIdx) {
      this.sectorIdx = sIdx;
      this.waveIdx = wIdx;
      const sector = SECTORS[sIdx];
      const wave = sector.waves[wIdx];

      this.spawnQueue = [];
      wave.spawns.forEach((group) => {
        for (let i = 0; i < group.count; i++) {
          this.spawnQueue.push(group.type);
        }
      });
      // Shuffle normal spawns
      for (let i = this.spawnQueue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.spawnQueue[i], this.spawnQueue[j]] = [this.spawnQueue[j], this.spawnQueue[i]];
      }

      this.spawnInterval = wave.interval;
      this.spawnTimer = 0.5;
      this.capsuleTimer = 5.5;
      this.waveClearDelay = 0;
      this.bossPending = wave.boss ? { type: wave.boss, name: wave.bossName } : null;
      if (this.player) this.player.overloadUsedWave = false;

      if (this.bossPending) {
        this.warningTimer = 1.7;
        this.warningText = `WARNING! ${this.bossPending.name}`;
        this.sfx.warning();
      } else {
        this.addFloatText(CANVAS_W / 2, 160, `SECTOR ${sector.id} - WAVE ${wIdx + 1}`, '#38bdf8', 1.4);
      }

      this.el.hudWave.textContent = `SECTOR ${sector.id} · WAVE ${wIdx + 1}/${sector.waves.length}`;
      this.el.hudDiff.textContent = this.diff.label;
    }

    spawnEnemy(type, isBoss = false) {
      const fromRight = Math.random() < 0.5 ? (this.player.x < CANVAS_W / 2) : Math.random() < 0.5;
      const x = isBoss ? CANVAS_W - 150 : (fromRight ? CANVAS_W - 56 : 22);
      const isElite = !isBoss && Math.random() < this.diff.eliteChance;
      const hpMult = this.diff.enemyHp * (isElite ? 1.45 : 1);
      const dmgMult = this.diff.enemyDmg * (isElite ? 1.2 : 1);

      let e = {
        id: this.nextId++,
        type,
        isBoss,
        isElite,
        x,
        y: GROUND_Y - 42,
        w: 36,
        h: 42,
        vx: 0,
        vy: 0,
        facing: x > this.player.x ? -1 : 1,
        hp: Math.round(45 * hpMult),
        maxHp: Math.round(45 * hpMult),
        dmg: Math.round(12 * dmgMult),
        tpReward: Math.round((isElite ? 18 : 9) * this.diff.tpMult),
        scoreReward: isElite ? 280 : 120,
        stateTimer: randRange(0.5, 1.3),
        attackCd: randRange(0.9, 1.8),
        stunTimer: 0,
        hurtFlash: 0,
        shielded: false,
        phase: 0,
        bossName: ''
      };

      if (type === 'metguard') {
        e.shielded = true;
        e.hp = Math.round(58 * hpMult);
        e.maxHp = e.hp;
        e.w = 36; e.h = 36; e.y = GROUND_Y - 36;
      } else if (type === 'hoverdrone') {
        e.hp = Math.round(36 * hpMult);
        e.maxHp = e.hp;
        e.w = 34; e.h = 30;
        e.y = randRange(120, 260);
        e.hoverBaseY = e.y;
        e.hoverPhase = Math.random() * Math.PI * 2;
      } else if (type === 'bladerunner') {
        e.hp = Math.round(48 * hpMult);
        e.maxHp = e.hp;
        e.dmg = Math.round(15 * dmgMult);
        e.w = 34; e.h = 44; e.y = GROUND_Y - 44;
      } else if (type === 'heavycannon') {
        const plat = PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)];
        e.x = plat.x + plat.w / 2 - 21;
        e.y = plat.y - 44;
        e.w = 42; e.h = 44;
        e.hp = Math.round(68 * hpMult);
        e.maxHp = e.hp;
        e.dmg = Math.round(16 * dmgMult);
        e.tpReward = Math.round((isElite ? 22 : 12) * this.diff.tpMult);
      } else if (type === 'guardCrusher') {
        e.bossName = 'GUARD CRUSHER';
        e.w = 64; e.h = 72; e.y = GROUND_Y - 72;
        e.hp = Math.round(460 * this.diff.enemyHp);
        e.maxHp = e.hp;
        e.dmg = Math.round(20 * this.diff.enemyDmg);
        e.tpReward = Math.round(65 * this.diff.tpMult);
        e.scoreReward = 1500;
        e.attackCd = 1.4;
      } else if (type === 'stormTurret') {
        e.bossName = 'STORM TURRET';
        e.w = 66; e.h = 58; e.x = CANVAS_W / 2 - 33; e.y = 140;
        e.hp = Math.round(560 * this.diff.enemyHp);
        e.maxHp = e.hp;
        e.dmg = Math.round(18 * this.diff.enemyDmg);
        e.tpReward = Math.round(85 * this.diff.tpMult);
        e.scoreReward = 2200;
        e.attackCd = 1.3;
        e.hoverPhase = 0;
      } else if (type === 'sigmaBlade') {
        e.bossName = 'SIGMA BLADE';
        e.w = 48; e.h = 62; e.y = GROUND_Y - 62;
        e.hp = Math.round(720 * this.diff.enemyHp);
        e.maxHp = e.hp;
        e.dmg = Math.round(22 * this.diff.enemyDmg);
        e.tpReward = Math.round(125 * this.diff.tpMult);
        e.scoreReward = 3500;
        e.attackCd = 1.1;
      }

      this.enemies.push(e);
      this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, isBoss ? '#fb7185' : '#38bdf8', isBoss ? 22 : 10);
    }

    spawnItemCapsule() {
      if (this.capsules.length >= 2) return;
      const plat = PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)];
      this.capsules.push({
        id: this.nextId++,
        x: plat.x + randRange(25, plat.w - 55),
        y: plat.y - 34,
        w: 30,
        h: 34,
        hp: 20,
        bob: Math.random() * Math.PI * 2
      });
    }

    // =========================================================================
    // 8. MAIN UPDATE LOOP
    // =========================================================================
    loop(timestamp) {
      if (!this.lastFrameTime) this.lastFrameTime = timestamp;
      let dt = (timestamp - this.lastFrameTime) / 1000;
      this.lastFrameTime = timestamp;
      dt = Math.min(dt, 0.05); // clamp dt on tab switch

      if (this.input.wasPressed('pause')) {
        if (this.state === 'PLAYING') this.setState('PAUSED');
        else if (this.state === 'PAUSED') this.setState('PLAYING');
      }

      if (this.state === 'PLAYING') {
        this.updatePlaying(dt);
      } else {
        this.bgScroll += dt * 18;
      }

      this.render();
      this.input.endFrame();
      requestAnimationFrame((t) => this.loop(t));
    }

    updatePlaying(dt) {
      this.runTime += dt;
      this.bgScroll += dt * 42;

      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.4);

      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.updateParticles(dt * 0.25);
        return;
      }

      if (this.warningTimer > 0) {
        this.warningTimer -= dt;
        if (this.warningTimer <= 0 && this.bossPending) {
          this.spawnEnemy(this.bossPending.type, true);
          this.bossPending = null;
        }
      }

      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 0;
      }

      // Spawner
      if (this.spawnQueue.length > 0 && this.warningTimer <= 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0 && this.enemies.length < 9) {
          this.spawnEnemy(this.spawnQueue.shift(), false);
          this.spawnTimer = this.spawnInterval;
        }
      }

      // Item capsule spawner
      this.capsuleTimer -= dt;
      if (this.capsuleTimer <= 0) {
        this.spawnItemCapsule();
        this.capsuleTimer = randRange(8, 12);
      }

      this.updatePlayer(dt);
      this.updateHitboxes(dt);
      this.updateNovaPulses(dt);
      this.updateHammers(dt);
      this.updateCorpses(dt);
      this.updateHazards(dt);
      this.updateEnemies(dt);
      this.updateProjectiles(dt);
      this.updateItems(dt);
      this.updateParticles(dt);

      // Wave clear check
      if (this.spawnQueue.length === 0 && !this.bossPending && this.enemies.length === 0) {
        this.waveClearDelay += dt;
        if (this.waveClearDelay >= 0.85) {
          this.handleWaveCleared();
        }
      }

      this.hudSyncTimer -= dt;
      if (this.hudSyncTimer <= 0) {
        this.hudSyncTimer = 0.1;
        this.refreshHudDom();
      }
    }

    // =========================================================================
    // 9. PLAYER PHYSICS, COMBAT & SPECIAL ABILITIES
    // =========================================================================
    updatePlayer(dt) {
      const p = this.player;
      p.animTime += dt;

      // Timers
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
      if (p.attackTimer > 0) p.attackTimer = Math.max(0, p.attackTimer - dt);
      if (p.attackCd > 0) p.attackCd = Math.max(0, p.attackCd - dt);
      if (p.busterCd > 0) p.busterCd = Math.max(0, p.busterCd - dt);
      if (p.comboWindow > 0) {
        p.comboWindow -= dt;
        if (p.comboWindow <= 0) p.comboStep = 0;
      }
      if (p.overdriveTimer > 0) p.overdriveTimer = Math.max(0, p.overdriveTimer - dt);
      if (p.stimTimer > 0) p.stimTimer = Math.max(0, p.stimTimer - dt);
      if (p.dropThroughTimer > 0) p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
      if (p.reactiveCd > 0) p.reactiveCd = Math.max(0, p.reactiveCd - dt);

      // Flash Beam (섬광) charge release
      if (p.flashChargeTimer > 0) {
        p.flashChargeTimer -= dt;
        p.vx *= 0.7;
        p.vy = 0;
        if (p.flashChargeTimer <= 0) {
          this.fireFlashBeam();
        }
      }

      if (p.meteorProcCd > 0) p.meteorProcCd = Math.max(0, p.meteorProcCd - dt);

      // Standby Passive: Blessed Hammer auto-summons 1 hammer every 6s during combat
      if (this.isStandby('blessedHammer') && this.enemies.length > 0) {
        p.autoHammerTimer -= dt;
        if (p.autoHammerTimer <= 0) {
          p.autoHammerTimer = 6.0;
          this.hammers.push({
            cx: p.x + p.w / 2,
            cy: p.y + p.h / 2,
            angle: Math.random() * Math.PI * 2,
            age: 0,
            life: 2.8,
            dmg: 26,
            hitCooldowns: new Map()
          });
        }
      }

      // Whirlwind active spin ticks
      if (p.whirlwindTimer > 0) {
        p.whirlwindTimer -= dt;
        p.whirlwindTick -= dt;
        if (p.whirlwindTick <= 0) {
          p.whirlwindTick = 0.14;
          this.sfx.slash(2);
          this.hitboxes.push({
            kind: 'whirlwind',
            owner: 'player',
            x: p.x + p.w / 2 - 62,
            y: p.y + p.h / 2 - 46,
            w: 124,
            h: 92,
            baseDmg: this.getSkillDmg(20),
            knockback: 140,
            timer: 0.11,
            maxTimer: 0.11,
            facing: p.facing,
            step: 2,
            hitIds: new Set(),
            followPlayer: true,
            offsetX: p.w / 2 - 62,
            offsetY: p.h / 2 - 46
          });
        }
      }

      // Reactive Shield Lv.3 auto barrier regen
      if (this.getPartLevel('reactive') >= 3 && !p.shieldReady) {
        p.shieldRegenTimer -= dt;
        if (p.shieldRegenTimer <= 0) {
          p.shieldReady = true;
          this.addFloatText(p.x + p.w / 2, p.y - 10, 'SHIELD READY', '#a78bfa', 0.9);
        }
      }

      for (const k of Object.keys(p.skillCds)) {
        if (p.skillCds[k] > 0) p.skillCds[k] = Math.max(0, p.skillCds[k] - dt);
      }

      // Passive SP regen (+3.0/s with Energy Reactor)
      const spRegen = 3.2 + (this.hasPassive('energyReactor') ? 3.0 : 0);
      p.sp = Math.min(p.maxSp, p.sp + dt * spRegen);

      const boosterLv = this.getPartLevel('booster');
      const shockLv = this.getPartLevel('shockBoots');
      const speedMult = (1 + (boosterLv === 1 ? 0.15 : boosterLv >= 2 ? 0.25 : 0))
        * (p.overdriveTimer > 0 ? 1.2 : 1)
        * (p.stimTimer > 0 ? 1.35 : 1)
        * (this.isStandby('stimpack') ? 1.08 : 1);
      const atkSpeedMult = (p.overdriveTimer > 0 ? 1.35 : 1)
        * (p.stimTimer > 0 ? 1.55 : 1)
        * (this.isStandby('stimpack') ? 1.10 : 1);
      const moveSpeed = 310 * speedMult;

      // Special abilities 6 slots (E, R, A, S, D, F)
      for (const slotKey of SKILL_SLOTS) {
        if (this.input.wasPressed(`skill${slotKey}`)) {
          const abId = this.store.data.equippedSlots[slotKey];
          if (abId) this.castAbility(abId);
        }
      }

      // Dash input (Phantom Dash standby reduces CD -18% & extends i-frames +0.08s)
      if (this.input.wasPressed('dash') && p.dashCd <= 0 && p.phantomTimer <= 0 && !p.gigaDropping) {
        const cdReduction = (boosterLv === 1 ? 0.8 : boosterLv >= 2 ? 0.65 : 1)
          * (this.isStandby('phantomDash') ? 0.82 : 1);
        p.dashTimer = 0.18;
        p.dashCd = 0.70 * cdReduction;
        p.invulnTimer = Math.max(p.invulnTimer, this.isStandby('phantomDash') ? 0.26 : 0.18);
        p.vy = 0;
        p.vx = p.facing * 720 * speedMult;
        this.sfx.dash();
      }

      // Movement
      const left = this.input.isHeld('left');
      const right = this.input.isHeld('right');
      const dir = (right ? 1 : 0) - (left ? 1 : 0);

      if (p.phantomTimer > 0) {
        p.phantomTimer -= dt;
        p.vx = p.facing * 920;
        p.vy = 0;
        this.afterimages.push({ x: p.x, y: p.y, w: p.w, h: p.h, facing: p.facing, color: '#38bdf8', alpha: 0.7 });
      } else if (p.gigaDropping) {
        p.vx = 0;
        p.vy = 1150;
        this.afterimages.push({ x: p.x, y: p.y, w: p.w, h: p.h, facing: p.facing, color: '#fbbf24', alpha: 0.7 });
      } else if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        p.vy = 0;
        this.afterimages.push({ x: p.x, y: p.y, w: p.w, h: p.h, facing: p.facing, color: p.overdriveTimer > 0 ? '#fb7185' : '#60a5fa', alpha: 0.55 });
        if (boosterLv >= 3) {
          p.dashFlameAccum += dt;
          if (p.dashFlameAccum >= 0.045) {
            p.dashFlameAccum = 0;
            this.hazards.push({
              kind: 'flame',
              x: p.x, y: p.y + p.h - 14, w: 34, h: 14,
              timer: 2.2, tick: 0, dmg: 10
            });
          }
        }
      } else {
        if (dir !== 0) {
          p.facing = dir;
          p.vx = dir * moveSpeed;
        } else {
          p.vx *= Math.pow(0.0008, dt);
          if (Math.abs(p.vx) < 8) p.vx = 0;
        }
      }

      // Coyote & Jump buffer
      if (p.onGround) {
        p.coyoteTimer = 0.09;
        p.jumpsUsed = 0;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      if (this.input.wasPressed('jump')) {
        if (this.input.isHeld('down') && p.onGround && p.y + p.h < GROUND_Y - 4) {
          p.dropThroughTimer = 0.18;
          p.onGround = false;
          p.y += 4;
        } else {
          p.jumpBuffer = 0.10;
        }
      } else {
        p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      }

      // Execute Jump (Ground/Coyote, Wall Kick, or Air Thruster Double Jump)
      const jumpPower = JUMP_VY * (shockLv >= 1 ? 1.07 : 1);
      if (p.jumpBuffer > 0 && p.phantomTimer <= 0 && !p.gigaDropping) {
        if (p.coyoteTimer > 0) {
          p.vy = jumpPower;
          p.onGround = false;
          p.coyoteTimer = 0;
          p.jumpBuffer = 0;
          p.jumpsUsed = 1;
          this.sfx.jump();
          this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#93c5fd', 5);
        } else if (p.onWall !== 0 && !p.onGround) {
          p.vy = jumpPower * 0.94;
          p.vx = -p.onWall * 410;
          p.facing = -p.onWall;
          p.jumpBuffer = 0;
          p.jumpsUsed = 1;
          this.sfx.jump();
          this.spawnBurst(p.onWall < 0 ? 4 : CANVAS_W - 4, p.y + p.h / 2, '#38bdf8', 7);
        } else if (p.jumpsUsed < p.maxJumps) {
          p.vy = jumpPower * 0.92;
          p.jumpsUsed += 1;
          p.jumpBuffer = 0;
          this.sfx.jump();
          this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#38bdf8', 9);
        }
      }

      // Variable jump height
      if (this.input.wasReleased('jump') && p.vy < -180 && !p.gigaDropping) {
        p.vy *= 0.48;
      }

      // Gravity
      if (p.dashTimer <= 0 && p.phantomTimer <= 0) {
        p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);
        // Wall slide friction
        if (p.onWall !== 0 && !p.onGround && p.vy > 190 && dir === p.onWall) {
          p.vy = 190;
        }
      }

      // Integrate position & resolve platforms
      const prevBottom = p.y + p.h;
      const wasOnGround = p.onGround;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Arena wall bounds
      p.onWall = 0;
      if (p.x <= 8) {
        p.x = 8;
        p.onWall = -1;
      } else if (p.x + p.w >= CANVAS_W - 8) {
        p.x = CANVAS_W - 8 - p.w;
        p.onWall = 1;
      }
      if (p.y < 16) {
        p.y = 16;
        if (p.vy < 0) p.vy = 0;
      }

      // Ground & One-way platform landing
      p.onGround = false;
      if (p.vy >= 0 && p.dropThroughTimer <= 0) {
        for (const plat of PLATFORMS) {
          if (
            p.x + p.w - 4 > plat.x &&
            p.x + 4 < plat.x + plat.w &&
            prevBottom <= plat.y + 8 &&
            p.y + p.h >= plat.y
          ) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.onGround = true;
            break;
          }
        }
      }

      if (p.y + p.h >= GROUND_Y) {
        p.y = GROUND_Y - p.h;
        p.vy = 0;
        p.onGround = true;
      }

      // Landing triggers (Giga Drop or Shock Boots)
      if (p.onGround && !wasOnGround) {
        if (p.gigaDropping) {
          p.gigaDropping = false;
          this.triggerGigaDropImpact();
        } else if (shockLv >= 1) {
          this.triggerShockLanding(shockLv);
        }
      }

      // Saber Attack (J / Z)
      if (this.input.wasPressed('saber') && p.attackCd <= 0 && p.phantomTimer <= 0 && !p.gigaDropping) {
        this.performSaberAttack(atkSpeedMult);
      }

      // Buster Attack (K / X)
      if (this.input.wasPressed('buster') && p.busterCd <= 0 && p.phantomTimer <= 0 && !p.gigaDropping) {
        this.performBusterShot(atkSpeedMult);
      }
    }

    performSaberAttack(atkSpeedMult) {
      const p = this.player;
      const bladeLv = this.getPartLevel('plasmaBlade');
      const shockLv = this.getPartLevel('shockBoots');
      const masteryDmg = this.hasPassive('saberMastery') ? 1.18 : 1.0;
      const masteryCd = this.hasPassive('saberMastery') ? 0.88 : 1.0;
      const dmgBonus = bladeLv === 1 ? 0.2 : bladeLv === 2 ? 0.4 : bladeLv >= 3 ? 0.65 : 0;
      const reachMult = (bladeLv === 1 ? 1.15 : bladeLv >= 2 ? 1.28 : 1) * (this.isStandby('whirlwind') ? 1.15 : 1);

      if (!p.onGround) {
        // Air 360 Spin Slash (Giga Drop standby +20% air damage)
        const airBonus = (shockLv >= 3 ? 1.4 : 1.0) * (this.isStandby('gigaDrop') ? 1.2 : 1.0);
        const size = Math.round(92 * reachMult);
        p.attackTimer = 0.16 / atkSpeedMult;
        p.attackCd = (0.24 * masteryCd) / atkSpeedMult;
        this.sfx.slash(2);
        this.hitboxes.push({
          kind: 'airSpin',
          owner: 'player',
          x: p.x + p.w / 2 - size / 2,
          y: p.y + p.h / 2 - size / 2,
          w: size,
          h: size,
          baseDmg: Math.round(24 * (1 + dmgBonus) * airBonus * masteryDmg),
          knockback: 220,
          timer: 0.14,
          maxTimer: 0.14,
          facing: p.facing,
          step: 0,
          hitIds: new Set(),
          followPlayer: true
        });
        return;
      }

      // Ground 3-hit combo
      p.comboStep = p.comboWindow > 0 ? (p.comboStep % 3) + 1 : 1;
      p.comboWindow = 0.48;

      const stepCfg = [
        null,
        { dmg: 22, w: 66, h: 46, dur: 0.12, cd: 0.19, kb: 170, lunge: 80 },
        { dmg: 27, w: 72, h: 58, dur: 0.14, cd: 0.21, kb: 210, lunge: 110 },
        { dmg: 38, w: 96, h: 60, dur: 0.18, cd: 0.30, kb: 360, lunge: 160 }
      ][p.comboStep];

      p.attackTimer = stepCfg.dur / atkSpeedMult;
      p.attackCd = (stepCfg.cd * masteryCd) / atkSpeedMult;
      p.vx = p.facing * stepCfg.lunge;
      this.sfx.slash(p.comboStep);

      const hw = Math.round(stepCfg.w * reachMult);
      const hh = Math.round(stepCfg.h * reachMult);
      const hx = p.comboStep === 3
        ? p.x + p.w / 2 - hw / 2 + p.facing * 12
        : (p.facing > 0 ? p.x + p.w - 6 : p.x - hw + 6);
      const hy = p.y + p.h - hh + 4;

      this.hitboxes.push({
        kind: 'saber',
        owner: 'player',
        x: hx,
        y: hy,
        w: hw,
        h: hh,
        baseDmg: Math.round(stepCfg.dmg * (1 + dmgBonus) * masteryDmg),
        knockback: stepCfg.kb,
        stun: (p.comboStep === 3 && this.isStandby('plasmaWave')) ? 0.35 : 0,
        timer: stepCfg.dur,
        maxTimer: stepCfg.dur,
        facing: p.facing,
        step: p.comboStep,
        hitIds: new Set(),
        followPlayer: true,
        offsetX: hx - p.x,
        offsetY: hy - p.y
      });

      // Plasma Blade Lv.3 launches forward sword wave on 3rd hit
      if (p.comboStep === 3 && bladeLv >= 3) {
        this.projectiles.push({
          owner: 'player',
          kind: 'swordWave',
          x: p.facing > 0 ? p.x + p.w : p.x - 26,
          y: p.y + 4,
          w: 26,
          h: 42,
          vx: p.facing * 560,
          vy: 0,
          dmg: Math.round(28 * (1 + dmgBonus) * masteryDmg),
          pierce: true,
          hitIds: new Set(),
          life: 0.65,
          color: '#22d3ee'
        });
      }
    }

    performBusterShot(atkSpeedMult) {
      const p = this.player;
      const busterLv = this.getPartLevel('rapidBuster');
      const flashStandby = this.isStandby('flashBeam');
      const busterDmgMult = flashStandby ? 1.3 : 1.0;
      const busterSpdMult = flashStandby ? 1.2 : 1.0;
      const cdBase = busterLv >= 1 ? 0.25 : 0.35;
      p.busterCd = cdBase / atkSpeedMult;
      this.sfx.buster();

      const spawnShot = (dy = 0, big = false) => {
        const freezeProc = this.isStandby('frozenOrb') && Math.random() < 0.25;
        this.projectiles.push({
          owner: 'player',
          kind: big ? 'chargeBuster' : 'buster',
          x: p.facing > 0 ? p.x + p.w : p.x - (big ? 24 : 14),
          y: p.y + 16 + dy,
          w: big ? 24 : 14,
          h: big ? 14 : 8,
          vx: p.facing * (big ? 700 : 620) * busterSpdMult,
          vy: 0,
          dmg: Math.round((big ? 26 : 12) * busterDmgMult),
          stun: freezeProc ? 0.5 : 0,
          pierce: big,
          hitIds: new Set(),
          life: 1.2,
          color: freezeProc ? '#67e8f9' : (big ? '#f97316' : '#fbbf24')
        });
      };

      if (busterLv >= 3) {
        spawnShot(-4, true);
      } else if (busterLv === 2) {
        spawnShot(-6, false);
        spawnShot(6, false);
      } else {
        spawnShot(0, false);
      }
    }

    // Special Abilities Dispatcher (14 Actives)
    castAbility(id) {
      if (!this.store.data.unlocks[id]) return;
      switch (id) {
        case 'phantomDash': this.tryPhantomDash(); break;
        case 'plasmaWave': this.tryPlasmaWave(); break;
        case 'gigaDrop': this.tryGigaDrop(); break;
        case 'gigaNova': this.tryGigaNova(); break;
        case 'stimpack': this.tryStimpack(); break;
        case 'whirlwind': this.tryWhirlwind(); break;
        case 'blinkStrike': this.tryBlinkStrike(); break;
        case 'frozenOrb': this.tryFrozenOrb(); break;
        case 'blessedHammer': this.tryBlessedHammer(); break;
        case 'corpseExplosion': this.tryCorpseExplosion(); break;
        case 'psiStorm': this.tryPsiStorm(); break;
        case 'meteor': this.tryMeteor(); break;
        case 'flashBeam': this.tryFlashBeam(); break;
        case 'nuclearLaunch': this.tryNuclearLaunch(); break;
        default: break;
      }
    }

    findNearestEnemy(maxDist = 9999) {
      const p = this.player;
      let best = null;
      let bestD = maxDist;
      for (const e of this.enemies) {
        const d = Math.hypot((e.x + e.w / 2) - (p.x + p.w / 2), (e.y + e.h / 2) - (p.y + p.h / 2));
        if (d < bestD) { bestD = d; best = e; }
      }
      return best;
    }

    tryStimpack() {
      const p = this.player;
      if (p.sp < 15 || p.skillCds.stimpack > 0) return;
      p.sp -= 15;
      p.skillCds.stimpack = this.getSkillCd(7.0);
      const costHp = Math.round(p.maxHp * 0.08);
      p.hp = Math.max(1, p.hp - costHp);
      p.stimTimer = 6.0;
      this.sfx.tone(520, 1180, 0.16, 'sawtooth', 0.09);
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#fb7185', 14);
      this.addFloatText(p.x + p.w / 2, p.y - 14, 'STIMPACK!!', '#fb7185', 1.25);
    }

    tryWhirlwind() {
      const p = this.player;
      if (p.sp < 28 || p.skillCds.whirlwind > 0) return;
      p.sp -= 28;
      p.skillCds.whirlwind = this.getSkillCd(3.5);
      p.whirlwindTimer = 1.3;
      p.whirlwindTick = 0;
      this.sfx.skill();
      this.addFloatText(p.x + p.w / 2, p.y - 12, 'WHIRLWIND!', '#38bdf8', 1.1);
    }

    tryBlinkStrike() {
      const p = this.player;
      if (p.sp < 22 || p.skillCds.blinkStrike > 0) return;
      p.sp -= 22;
      p.skillCds.blinkStrike = this.getSkillCd(3.0);
      this.afterimages.push({ x: p.x, y: p.y, w: p.w, h: p.h, facing: p.facing, color: '#a78bfa', alpha: 0.9 });
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#a78bfa', 12);

      const target = this.findNearestEnemy(380);
      if (target) {
        const behindX = target.x + (target.x >= p.x ? target.w + 8 : -p.w - 8);
        p.x = clamp(behindX, 12, CANVAS_W - 12 - p.w);
        p.y = clamp(target.y + target.h - p.h, 24, GROUND_Y - p.h);
        p.facing = target.x >= p.x ? 1 : -1;
      } else {
        p.x = clamp(p.x + p.facing * 210, 12, CANVAS_W - 12 - p.w);
      }
      p.vy = 0;
      p.invulnTimer = Math.max(p.invulnTimer, 0.28);
      this.sfx.tone(720, 260, 0.14, 'triangle', 0.09);
      this.triggerShake(0.14, 5);
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#c084fc', 16);
      this.hitboxes.push({
        kind: 'blinkBurst',
        owner: 'player',
        x: p.x + p.w / 2 - 75,
        y: p.y + p.h / 2 - 55,
        w: 150,
        h: 110,
        baseDmg: this.getSkillDmg(58),
        knockback: 260,
        timer: 0.16,
        maxTimer: 0.16,
        facing: p.facing,
        step: 3,
        hitIds: new Set(),
        followPlayer: false
      });
    }

    tryFrozenOrb() {
      const p = this.player;
      if (p.sp < 32 || p.skillCds.frozenOrb > 0) return;
      p.sp -= 32;
      p.skillCds.frozenOrb = this.getSkillCd(4.5);
      this.sfx.tone(880, 420, 0.2, 'sine', 0.08);
      this.projectiles.push({
        owner: 'player',
        kind: 'frozenOrb',
        x: p.facing > 0 ? p.x + p.w : p.x - 32,
        y: p.y + 8,
        w: 32,
        h: 32,
        vx: p.facing * 210,
        vy: 0,
        dmg: this.getSkillDmg(26),
        stun: 0.7,
        pierce: true,
        hitIds: new Set(),
        emitTimer: 0.05,
        emitAngle: 0,
        life: 1.55,
        color: '#67e8f9'
      });
    }

    tryBlessedHammer() {
      const p = this.player;
      if (p.sp < 30 || p.skillCds.blessedHammer > 0) return;
      p.sp -= 30;
      p.skillCds.blessedHammer = this.getSkillCd(4.5);
      this.sfx.tone(440, 740, 0.16, 'triangle', 0.08);
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      for (let i = 0; i < 3; i++) {
        this.hammers.push({
          cx, cy,
          angle: (Math.PI * 2 / 3) * i,
          age: 0,
          life: 3.2,
          dmg: this.getSkillDmg(32),
          hitCooldowns: new Map()
        });
      }
    }

    tryCorpseExplosion() {
      const p = this.player;
      if (p.sp < 30 || p.skillCds.corpseExplosion > 0) return;
      p.sp -= 30;
      p.skillCds.corpseExplosion = this.getSkillCd(4.0);
      this.sfx.nova();
      this.triggerShake(0.24, 9);

      const targets = this.corpses.length > 0
        ? this.corpses.splice(0, 5)
        : (() => {
            const near = this.findNearestEnemy();
            return near
              ? [{ x: near.x + near.w / 2, y: near.y + near.h / 2 }]
              : [{ x: clamp(p.x + p.facing * 150, 60, CANVAS_W - 60), y: p.y + p.h / 2 }];
          })();

      targets.forEach((c) => {
        this.spawnBurst(c.x, c.y, '#ef4444', 22);
        this.addFloatText(c.x, c.y - 16, 'CORPSE BLAST!', '#fb7185', 1.05);
        this.hitboxes.push({
          kind: 'corpseBlast',
          owner: 'player',
          x: c.x - 110,
          y: c.y - 110,
          w: 220,
          h: 220,
          baseDmg: this.getSkillDmg(72),
          knockback: 300,
          launchVy: -260,
          timer: 0.18,
          maxTimer: 0.18,
          facing: p.facing,
          step: 3,
          hitIds: new Set(),
          followPlayer: false
        });
      });
    }

    tryPsiStorm() {
      const p = this.player;
      if (p.sp < 40 || p.skillCds.psiStorm > 0) return;
      p.sp -= 40;
      p.skillCds.psiStorm = this.getSkillCd(5.5);
      this.sfx.tone(920, 280, 0.25, 'sawtooth', 0.09);
      const near = this.findNearestEnemy(480);
      const tx = near ? near.x + near.w / 2 : clamp(p.x + p.facing * 200, 90, CANVAS_W - 90);
      const ty = near ? near.y + near.h / 2 : GROUND_Y - 90;
      this.hazards.push({
        kind: 'psiStorm',
        x: clamp(tx - 85, 10, CANVAS_W - 180),
        y: clamp(ty - 105, 40, GROUND_Y - 190),
        w: 170,
        h: 195,
        timer: 2.4,
        maxTimer: 2.4,
        tick: 0,
        dmg: this.getSkillDmg(22)
      });
      this.addFloatText(tx, Math.max(60, ty - 110), 'PSIONIC STORM!', '#38bdf8', 1.15);
    }

    tryMeteor() {
      const p = this.player;
      if (p.sp < 45 || p.skillCds.meteor > 0) return;
      p.sp -= 45;
      p.skillCds.meteor = this.getSkillCd(6.0);
      this.sfx.tone(240, 110, 0.28, 'sawtooth', 0.08);
      const near = this.findNearestEnemy(520);
      const tx = near ? near.x + near.w / 2 : clamp(p.x + p.facing * 220, 90, CANVAS_W - 90);
      this.hazards.push({
        kind: 'meteorFall',
        x: tx,
        y: GROUND_Y,
        w: 150,
        h: 150,
        timer: 0.62,
        maxTimer: 0.62,
        tick: 0,
        dmg: this.getSkillDmg(88)
      });
      this.addFloatText(tx, GROUND_Y - 60, 'METEOR INCOMING!', '#f97316', 1.1);
    }

    tryFlashBeam() {
      const p = this.player;
      if (p.sp < 55 || p.skillCds.flashBeam > 0 || p.flashChargeTimer > 0) return;
      p.sp -= 55;
      p.skillCds.flashBeam = this.getSkillCd(7.5);
      p.flashChargeTimer = 0.42;
      p.invulnTimer = Math.max(p.invulnTimer, 0.72);
      this.sfx.tone(220, 980, 0.40, 'sawtooth', 0.09);
      this.addFloatText(p.x + p.w / 2, p.y - 16, '섬광 차지!', '#fbbf24', 1.15);
    }

    fireFlashBeam() {
      const p = this.player;
      this.sfx.nova();
      this.triggerShake(0.32, 10);
      this.flashAlpha = 0.35;
      const beamX = p.facing > 0 ? p.x + p.w : 0;
      const beamW = p.facing > 0 ? CANVAS_W - beamX : p.x;
      const beamY = p.y - 11;
      const beamH = 68;

      this.hazards.push({
        kind: 'flashBeam',
        x: beamX,
        y: beamY,
        w: Math.max(20, beamW),
        h: beamH,
        timer: 0.34,
        maxTimer: 0.34,
        tick: 99,
        dmg: 0
      });

      this.hitboxes.push({
        kind: 'flashHit',
        owner: 'player',
        x: beamX,
        y: beamY,
        w: Math.max(20, beamW),
        h: beamH,
        baseDmg: this.getSkillDmg(118),
        knockback: 420,
        stun: 0.5,
        timer: 0.22,
        maxTimer: 0.22,
        facing: p.facing,
        step: 3,
        hitIds: new Set(),
        followPlayer: false
      });
    }

    tryNuclearLaunch() {
      const p = this.player;
      if (p.sp < 100 || p.skillCds.nuclearLaunch > 0) return;
      p.sp -= 100;
      p.skillCds.nuclearLaunch = this.getSkillCd(14.0);
      p.invulnTimer = Math.max(p.invulnTimer, 2.2);
      const near = this.findNearestEnemy();
      const tx = near ? near.x + near.w / 2 : CANVAS_W / 2;
      this.sfx.warning();
      this.addFloatText(CANVAS_W / 2, 120, 'NUCLEAR LAUNCH DETECTED', '#ef4444', 1.65);
      this.hazards.push({
        kind: 'nukeTarget',
        x: clamp(tx, 100, CANVAS_W - 100),
        y: GROUND_Y,
        w: 220,
        h: 220,
        timer: 1.1,
        maxTimer: 1.1,
        tick: 0,
        dmg: this.getSkillDmg(60)
      });
    }

    tryPhantomDash() {
      const p = this.player;
      if (!this.store.data.unlocks.phantomDash) return;
      if (p.sp < 25 || p.skillCds.phantomDash > 0) return;
      p.sp -= 25;
      p.skillCds.phantomDash = this.getSkillCd(3.0);
      p.phantomTimer = 0.22;
      p.invulnTimer = Math.max(p.invulnTimer, 0.30);
      this.sfx.skill();
      this.triggerShake(0.14, 5);
      this.hitboxes.push({
        kind: 'phantom',
        owner: 'player',
        x: p.x - 10,
        y: p.y - 6,
        w: p.w + 26,
        h: p.h + 12,
        baseDmg: this.getSkillDmg(52),
        knockback: 320,
        timer: 0.22,
        maxTimer: 0.22,
        facing: p.facing,
        step: 3,
        hitIds: new Set(),
        followPlayer: true,
        offsetX: -10,
        offsetY: -6
      });
    }

    tryPlasmaWave() {
      const p = this.player;
      if (!this.store.data.unlocks.plasmaWave) return;
      if (p.sp < 35 || p.skillCds.plasmaWave > 0) return;
      p.sp -= 35;
      p.skillCds.plasmaWave = this.getSkillCd(4.0);
      this.sfx.skill();
      this.triggerShake(0.16, 6);
      this.projectiles.push({
        owner: 'player',
        kind: 'plasmaWave',
        x: p.facing > 0 ? p.x + p.w : p.x - 42,
        y: p.y + p.h - 48,
        w: 42,
        h: 48,
        vx: p.facing * 520,
        vy: 0,
        dmg: this.getSkillDmg(56),
        stun: 0.65,
        pierce: true,
        hitIds: new Set(),
        life: 1.5,
        color: '#38bdf8'
      });
    }

    tryGigaDrop() {
      const p = this.player;
      if (!this.store.data.unlocks.gigaDrop) return;
      if (p.onGround || p.gigaDropping) return;
      if (p.sp < 40 || p.skillCds.gigaDrop > 0) return;
      p.sp -= 40;
      p.skillCds.gigaDrop = this.getSkillCd(5.0);
      p.gigaDropping = true;
      p.invulnTimer = Math.max(p.invulnTimer, 0.45);
      p.vy = 1150;
      this.sfx.skill();
    }

    triggerGigaDropImpact() {
      const p = this.player;
      this.sfx.nova();
      this.triggerShake(0.28, 10);
      this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#fbbf24', 24);
      this.hitboxes.push({
        kind: 'shockwave',
        owner: 'player',
        x: p.x + p.w / 2 - 180,
        y: p.y + p.h - 68,
        w: 360,
        h: 72,
        baseDmg: this.getSkillDmg(66),
        knockback: 260,
        launchVy: -480,
        timer: 0.18,
        maxTimer: 0.18,
        facing: p.facing,
        step: 3,
        hitIds: new Set(),
        followPlayer: false
      });
    }

    tryGigaNova() {
      const p = this.player;
      if (!this.store.data.unlocks.gigaNova) return;
      if (p.sp < 100 || p.skillCds.gigaNova > 0) return;
      p.sp -= 100;
      p.skillCds.gigaNova = this.getSkillCd(12.0);
      p.invulnTimer = Math.max(p.invulnTimer, 2.0);
      this.sfx.nova();
      this.flashAlpha = 0.75;
      this.triggerShake(0.45, 12);
      this.addFloatText(CANVAS_W / 2, 130, 'OVERCLOCK NOVA!!', '#fbbf24', 1.7);
      for (let i = 0; i < 4; i++) {
        this.novaPulses.push({ delay: i * 0.18, dmg: this.getSkillDmg(30) });
      }
    }

    triggerShockLanding(lv) {
      const p = this.player;
      const radius = lv >= 2 ? 120 : 72;
      const dmg = lv >= 2 ? 22 : 11;
      this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#fde047', 10);
      this.hitboxes.push({
        kind: 'shockwave',
        owner: 'player',
        x: p.x + p.w / 2 - radius,
        y: p.y + p.h - 32,
        w: radius * 2,
        h: 34,
        baseDmg: dmg,
        knockback: 180,
        timer: 0.12,
        maxTimer: 0.12,
        facing: p.facing,
        step: 1,
        hitIds: new Set(),
        followPlayer: false
      });
    }

    // =========================================================================
    // 10. DAMAGE, HITBOXES, ENEMIES, PROJECTILES, LOOT
    // =========================================================================
    computePlayerDamage(baseDmg, enemy = null) {
      const scanLv = this.getPartLevel('scanner');
      const stimBonus = this.player && this.player.stimTimer > 0 ? 0.15 : 0;
      const critChance = 0.08 + stimBonus + (scanLv === 1 ? 0.12 : scanLv === 2 ? 0.22 : scanLv >= 3 ? 0.32 : 0);
      const isCrit = Math.random() < critChance;
      const critMult = isCrit ? (scanLv >= 3 ? 1.8 : 1.5) : 1;
      const comboDmgMult = this.hasPassive('comboCore')
        ? (1 + Math.min(0.30, Math.floor(this.combo / 10) * 0.06))
        : 1;
      const bossMult = (enemy && (enemy.isBoss || enemy.isElite) && this.isStandby('nuclearLaunch')) ? 1.2 : 1;
      return { dmg: Math.max(1, Math.round(baseDmg * critMult * comboDmgMult * bossMult)), isCrit };
    }

    damageEnemy(enemy, baseDmg, kbX = 0, launchVy = 0, stun = 0, isBuster = false) {
      // Met Guard frontal shield blocks normal buster shots
      if (enemy.shielded && isBuster && ((enemy.facing < 0 && this.player.x < enemy.x) || (enemy.facing > 0 && this.player.x > enemy.x))) {
        this.sfx.clang();
        this.addFloatText(enemy.x + enemy.w / 2, enemy.y - 6, 'GUARD', '#94a3b8', 0.85);
        return;
      }

      if (enemy.shielded && !isBuster) {
        enemy.shielded = false;
        this.addFloatText(enemy.x + enemy.w / 2, enemy.y - 16, 'BREAK!', '#fbbf24', 0.95);
      }

      const { dmg, isCrit } = this.computePlayerDamage(baseDmg, enemy);
      let extraBurn = 0;
      if (this.isStandby('meteor') && this.player.meteorProcCd <= 0) {
        this.player.meteorProcCd = 5.0;
        extraBurn = 12;
        this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#f97316', 10);
        this.addFloatText(enemy.x + enemy.w / 2, enemy.y - 18, '+12 BURN', '#f97316', 0.9);
      }

      enemy.hp -= (dmg + extraBurn);
      enemy.hurtFlash = 0.12;

      const resist = enemy.isBoss ? 0.2 : 1;
      enemy.vx += kbX * resist;
      if (launchVy && !enemy.isBoss) enemy.vy = launchVy;
      if (stun > 0) enemy.stunTimer = Math.max(enemy.stunTimer, enemy.isBoss ? stun * 0.25 : stun);

      // Combo & SP gain (Combo Core extends duration, Energy Reactor boosts SP gain)
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.comboTimer = this.hasPassive('comboCore') ? 5.5 : 3.5;
      const spGain = (isBuster ? 2.5 : 6) * (this.hasPassive('energyReactor') ? 1.35 : 1);
      this.player.sp = Math.min(this.player.maxSp, this.player.sp + spGain);

      this.sfx.hit(isCrit);
      if (!isBuster) {
        this.hitstopTimer = Math.max(this.hitstopTimer, isCrit ? 0.05 : 0.032);
      }
      if (isCrit) this.triggerShake(0.1, 4);

      this.addFloatText(
        enemy.x + enemy.w / 2 + randRange(-10, 10),
        enemy.y - 4,
        isCrit ? `${dmg}!` : `${dmg}`,
        isCrit ? '#fbbf24' : '#f8fafc',
        isCrit ? 1.25 : 0.95
      );
      this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, isCrit ? '#fbbf24' : '#38bdf8', isCrit ? 12 : 6);

      if (enemy.hp <= 0) {
        this.killEnemy(enemy);
      }
    }

    killEnemy(e) {
      const idx = this.enemies.indexOf(e);
      if (idx !== -1) this.enemies.splice(idx, 1);

      const comboMult = 1 + Math.min(0.5, Math.floor(this.combo / 10) * 0.1);
      const magnetLv = this.getPartLevel('magnet');
      const tpPartMult = 1 + (magnetLv === 1 ? 0.15 : magnetLv === 2 ? 0.30 : magnetLv >= 3 ? 0.50 : 0);
      const nukeStandbyTp = this.isStandby('nuclearLaunch') ? 1.15 : 1;
      const tpGain = Math.max(1, Math.round(e.tpReward * comboMult * tpPartMult * nukeStandbyTp));

      this.score += Math.round(e.scoreReward * comboMult);
      this.runTp += tpGain;
      this.store.addTp(tpGain);

      // Nano Repair passive: heal +10 HP every 6 kills
      if (this.player) {
        this.player.killCount += 1;
        if (this.hasPassive('nanoRepair') && this.player.killCount % 6 === 0) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 10);
          this.addFloatText(this.player.x + this.player.w / 2, this.player.y - 12, '+10 NANO', '#4ade80', 0.95);
        }
      }

      // Corpse Explosion standby passive: 30% chance mini chain explosion on kill
      if (this.isStandby('corpseExplosion') && Math.random() < 0.30) {
        const cx = e.x + e.w / 2;
        const cy = e.y + e.h / 2;
        this.spawnBurst(cx, cy, '#ef4444', 14);
        this.hitboxes.push({
          kind: 'corpseBlast',
          owner: 'player',
          x: cx - 65,
          y: cy - 65,
          w: 130,
          h: 130,
          baseDmg: 26,
          knockback: 180,
          timer: 0.14,
          maxTimer: 0.14,
          facing: 1,
          step: 2,
          hitIds: new Set([e.id]),
          followPlayer: false
        });
      }

      this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, e.isBoss ? '#fb7185' : '#fbbf24', e.isBoss ? 36 : 16);
      this.addFloatText(e.x + e.w / 2, e.y, `+${tpGain} TP`, '#fbbf24', 1.0);

      // Leave scrap corpse marker for Corpse Explosion
      this.corpses.push({ x: e.x + e.w / 2, y: Math.min(GROUND_Y - 14, e.y + e.h - 14), life: 8.0 });
      if (this.corpses.length > 5) this.corpses.shift();
      if (e.isBoss) {
        this.triggerShake(0.4, 12);
        this.hitstopTimer = 0.08;
        this.flashAlpha = 0.6;
      }

      // Loot drops
      const dropChance = e.isBoss ? 1.0 : (e.isElite ? 0.85 : this.diff.dropRate);
      if (Math.random() < dropChance) {
        this.spawnDropItem(e.x + e.w / 2, e.y + e.h / 2, e.isBoss || e.isElite);
      }
    }

    spawnDropItem(x, y, highTier = false) {
      const r = Math.random();
      let kind = 'tpSmall';
      if (highTier) {
        if (r < 0.35) kind = 'hpBig';
        else if (r < 0.65) kind = 'tpGold';
        else if (r < 0.85) kind = 'overdrive';
        else kind = 'spCell';
      } else {
        if (r < 0.34) kind = 'hpSmall';
        else if (r < 0.58) kind = 'spCell';
        else if (r < 0.86) kind = 'tpSmall';
        else if (r < 0.94) kind = 'tpGold';
        else kind = 'overdrive';
      }

      this.items.push({
        x: x - 11,
        y: y - 11,
        w: 22,
        h: 22,
        vx: randRange(-70, 70),
        vy: -240,
        kind,
        life: 10.0
      });
    }

    hurtPlayer(rawDmg, srcX) {
      const p = this.player;
      if (p.invulnTimer > 0) return;

      // Blink Strike standby passive: 12% dodge chance
      if (this.isStandby('blinkStrike') && Math.random() < 0.12) {
        p.invulnTimer = 0.45;
        this.sfx.tone(740, 960, 0.08, 'triangle', 0.06);
        this.addFloatText(p.x + p.w / 2, p.y - 12, 'EVADE!', '#c084fc', 1.1);
        this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#c084fc', 10);
        return;
      }

      // Reactive Shield Lv.3 absorbs 1 hit completely
      if (p.shieldReady) {
        p.shieldReady = false;
        p.shieldRegenTimer = 10;
        p.invulnTimer = 0.6;
        this.sfx.clang();
        this.addFloatText(p.x + p.w / 2, p.y - 10, 'SHIELD BLOCK!', '#a78bfa', 1.15);
        this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#a78bfa', 16);
        return;
      }

      const cerLv = this.getPartLevel('ceramic');
      const dmgReduce = cerLv === 1 ? 0.9 : cerLv === 2 ? 0.8 : cerLv >= 3 ? 0.7 : 1;
      const dmg = Math.max(1, Math.round(rawDmg * dmgReduce));

      p.hp = Math.max(0, p.hp - dmg);
      p.invulnTimer = 0.85 + (this.isStandby('blinkStrike') ? 0.30 : 0);
      p.vx = (p.x + p.w / 2 < srcX ? -1 : 1) * 260;
      p.vy = -240;
      this.combo = 0;
      this.sfx.hurt();
      this.triggerShake(0.22, 8);
      this.addFloatText(p.x + p.w / 2, p.y - 6, `-${dmg}`, '#fb7185', 1.2);

      // Overload Shield passive: trigger 1.5s invuln + shockwave when dropping under 30% HP (1/wave)
      if (p.hp > 0 && p.hp / p.maxHp < 0.30 && this.hasPassive('overloadShield') && !p.overloadUsedWave) {
        p.overloadUsedWave = true;
        p.invulnTimer = Math.max(p.invulnTimer, 1.5);
        this.sfx.skill();
        this.addFloatText(p.x + p.w / 2, p.y - 24, 'OVERLOAD SHIELD!', '#38bdf8', 1.2);
        this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#38bdf8', 22);
        this.hitboxes.push({
          kind: 'shockwave',
          owner: 'player',
          x: p.x + p.w / 2 - 140,
          y: p.y + p.h / 2 - 75,
          w: 280,
          h: 150,
          baseDmg: 36,
          knockback: 460,
          timer: 0.18,
          maxTimer: 0.18,
          facing: p.facing,
          step: 3,
          hitIds: new Set(),
          followPlayer: false
        });
      }

      // Reactive Shield shockwave counter
      const reactLv = this.getPartLevel('reactive');
      if (reactLv >= 1 && p.reactiveCd <= 0) {
        p.reactiveCd = reactLv >= 3 ? 4 : reactLv === 2 ? 6 : 9;
        this.hitboxes.push({
          kind: 'shockwave',
          owner: 'player',
          x: p.x + p.w / 2 - 140,
          y: p.y + p.h / 2 - 70,
          w: 280,
          h: 140,
          baseDmg: reactLv >= 2 ? 32 : 16,
          knockback: 420,
          timer: 0.16,
          maxTimer: 0.16,
          facing: p.facing,
          step: 2,
          hitIds: new Set(),
          followPlayer: false
        });
        this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#a78bfa', 18);
      }

      if (p.hp <= 0) {
        this.finishRun(false);
      }
    }

    updateHitboxes(dt) {
      const p = this.player;
      for (let i = this.hitboxes.length - 1; i >= 0; i--) {
        const hb = this.hitboxes[i];
        hb.timer -= dt;
        if (hb.followPlayer) {
          if (hb.kind === 'airSpin') {
            hb.x = p.x + p.w / 2 - hb.w / 2;
            hb.y = p.y + p.h / 2 - hb.h / 2;
          } else {
            hb.x = p.x + (hb.offsetX || 0);
            hb.y = p.y + (hb.offsetY || 0);
          }
        }

        // Check enemies
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (hb.hitIds.has(e.id)) continue;
          if (aabb(hb, e)) {
            hb.hitIds.add(e.id);
            const kbDir = (e.x + e.w / 2 >= p.x + p.w / 2) ? 1 : -1;
            this.damageEnemy(e, hb.baseDmg, kbDir * hb.knockback, hb.launchVy || 0, hb.stun || 0, false);
          }
        }

        // Check item capsules
        for (let c = this.capsules.length - 1; c >= 0; c--) {
          const cap = this.capsules[c];
          if (hb.hitIds.has(cap.id)) continue;
          if (aabb(hb, cap)) {
            hb.hitIds.add(cap.id);
            this.breakCapsule(c);
          }
        }

        if (hb.timer <= 0) this.hitboxes.splice(i, 1);
      }
    }

    breakCapsule(index) {
      const cap = this.capsules[index];
      this.capsules.splice(index, 1);
      this.sfx.pickup();
      this.spawnBurst(cap.x + cap.w / 2, cap.y + cap.h / 2, '#4ade80', 14);
      this.spawnDropItem(cap.x + cap.w / 2, cap.y + cap.h / 2, true);
    }

    updateNovaPulses(dt) {
      for (let i = this.novaPulses.length - 1; i >= 0; i--) {
        const np = this.novaPulses[i];
        np.delay -= dt;
        if (np.delay <= 0) {
          this.novaPulses.splice(i, 1);
          this.flashAlpha = 0.42;
          this.triggerShake(0.14, 7);
          for (let j = this.enemies.length - 1; j >= 0; j--) {
            const e = this.enemies[j];
            this.damageEnemy(e, np.dmg, 0, -140, 0.3, false);
          }
        }
      }
    }

    updateHammers(dt) {
      for (let i = this.hammers.length - 1; i >= 0; i--) {
        const hm = this.hammers[i];
        hm.age += dt;
        hm.life -= dt;
        hm.angle += 6.2 * dt;
        const radius = 26 + hm.age * 58;
        const hx = hm.cx + Math.cos(hm.angle) * radius - 13;
        const hy = hm.cy + Math.sin(hm.angle) * radius - 13;
        hm.x = hx; hm.y = hy; hm.w = 26; hm.h = 26;

        for (const [eid, cd] of hm.hitCooldowns.entries()) {
          if (cd - dt <= 0) hm.hitCooldowns.delete(eid);
          else hm.hitCooldowns.set(eid, cd - dt);
        }

        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (hm.hitCooldowns.has(e.id)) continue;
          if (aabb(hm, e)) {
            hm.hitCooldowns.set(e.id, 0.35);
            this.damageEnemy(e, hm.dmg, Math.sign(e.x - hm.cx) * 140, 0, 0, false);
          }
        }

        if (hm.life <= 0) this.hammers.splice(i, 1);
      }
    }

    updateCorpses(dt) {
      for (let i = this.corpses.length - 1; i >= 0; i--) {
        this.corpses[i].life -= dt;
        if (this.corpses[i].life <= 0) this.corpses.splice(i, 1);
      }
    }

    updateHazards(dt) {
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const h = this.hazards[i];
        h.timer -= dt;
        h.tick -= dt;
        if (h.kind === 'flame' && h.tick <= 0) {
          h.tick = 0.35;
          for (let j = this.enemies.length - 1; j >= 0; j--) {
            if (aabb(h, this.enemies[j])) {
              this.damageEnemy(this.enemies[j], h.dmg, 0, 0, 0, true);
            }
          }
        } else if (h.kind === 'psiStorm' && h.tick <= 0) {
          h.tick = 0.28;
          this.sfx.tone(680, 320, 0.07, 'sawtooth', 0.04);
          for (let j = this.enemies.length - 1; j >= 0; j--) {
            if (aabb(h, this.enemies[j])) {
              this.damageEnemy(this.enemies[j], h.dmg, 0, 0, 0.25, false);
            }
          }
        } else if (h.kind === 'meteorFall' && h.timer <= 0) {
          this.sfx.nova();
          this.triggerShake(0.35, 11);
          this.flashAlpha = 0.35;
          this.spawnBurst(h.x, GROUND_Y - 20, '#f97316', 32);
          this.hitboxes.push({
            kind: 'corpseBlast',
            owner: 'player',
            x: h.x - 155,
            y: GROUND_Y - 170,
            w: 310,
            h: 175,
            baseDmg: h.dmg,
            knockback: 340,
            launchVy: -360,
            timer: 0.22,
            maxTimer: 0.22,
            facing: 1,
            step: 3,
            hitIds: new Set(),
            followPlayer: false
          });
          this.hazards.push({
            kind: 'flame',
            x: clamp(h.x - 95, 12, CANVAS_W - 202),
            y: GROUND_Y - 16,
            w: 190,
            h: 16,
            timer: 3.5,
            tick: 0,
            dmg: 14
          });
        } else if (h.kind === 'nukeTarget' && h.timer <= 0) {
          this.sfx.nova();
          this.triggerShake(0.65, 15);
          this.flashAlpha = 0.9;
          this.spawnBurst(h.x, GROUND_Y - 40, '#fde047', 48);
          this.spawnBurst(h.x, GROUND_Y - 120, '#ef4444', 36);
          this.addFloatText(h.x, 160, 'NUCLEAR IMPACT!!', '#fde047', 1.8);
          for (let k = 0; k < 3; k++) {
            this.novaPulses.push({ delay: k * 0.2, dmg: h.dmg });
          }
          this.hazards.push({
            kind: 'flame',
            x: clamp(h.x - 160, 12, CANVAS_W - 332),
            y: GROUND_Y - 18,
            w: 320,
            h: 18,
            timer: 4.0,
            tick: 0,
            dmg: 18
          });
        }
        if (h.timer <= 0) this.hazards.splice(i, 1);
      }
    }

    updateEnemies(dt) {
      const p = this.player;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.hurtFlash > 0) e.hurtFlash -= dt;
        if (e.stunTimer > 0) {
          e.stunTimer -= dt;
          e.vx *= 0.85;
        } else {
          this.updateEnemyAI(e, dt);
        }

        // Physics for grounded enemies
        const flying = e.type === 'hoverdrone' || e.type === 'stormTurret';
        if (!flying) {
          e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * dt);
        }

        const prevBottom = e.y + e.h;
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        e.x = clamp(e.x, 12, CANVAS_W - 12 - e.w);
        if (!flying) {
          if (e.type === 'heavycannon') {
            for (const plat of PLATFORMS) {
              if (e.x + e.w > plat.x && e.x < plat.x + plat.w && prevBottom <= plat.y + 8 && e.y + e.h >= plat.y) {
                e.y = plat.y - e.h;
                e.vy = 0;
              }
            }
          }
          if (e.y + e.h >= GROUND_Y) {
            e.y = GROUND_Y - e.h;
            e.vy = 0;
          }
        }

        // Contact damage to player
        if (aabb(e, p)) {
          this.hurtPlayer(e.dmg, e.x + e.w / 2);
        }
      }
    }

    updateEnemyAI(e, dt) {
      const p = this.player;
      const dx = (p.x + p.w / 2) - (e.x + e.w / 2);
      const dy = (p.y + p.h / 2) - (e.y + e.h / 2);
      const dist = Math.hypot(dx, dy) || 1;
      e.facing = dx >= 0 ? 1 : -1;
      e.attackCd -= dt;

      if (e.type === 'metguard') {
        e.vx = e.facing * 92;
      } else if (e.type === 'bladerunner') {
        if (Math.abs(dx) < 220 && e.attackCd <= 0) {
          e.vx = e.facing * 360;
          e.vy = -210;
          e.attackCd = 1.6;
        } else {
          e.vx += (e.facing * 185 - e.vx) * Math.min(1, dt * 6);
        }
      } else if (e.type === 'hoverdrone') {
        e.hoverPhase += dt * 3;
        const targetX = clamp(p.x + (dx > 0 ? -180 : 180), 60, CANVAS_W - 90);
        e.vx = clamp((targetX - e.x) * 2.2, -160, 160);
        e.y = e.hoverBaseY + Math.sin(e.hoverPhase) * 26;
        if (e.attackCd <= 0) {
          e.attackCd = 2.0 / this.diff.projSpeed;
          this.fireEnemyProjectile(e, dx / dist, dy / dist, 310, e.dmg, '#fb7185');
        }
      } else if (e.type === 'heavycannon') {
        e.vx *= 0.85;
        if (e.attackCd <= 0) {
          e.attackCd = 2.2 / this.diff.projSpeed;
          this.fireEnemyProjectile(e, dx / dist, dy / dist, 340, e.dmg, '#f97316', 14);
        }
      } else if (e.type === 'guardCrusher') {
        // Boss 1: Charge + Jump Slam
        e.vx *= 0.92;
        if (e.attackCd <= 0) {
          e.phase = (e.phase + 1) % 3;
          if (e.phase === 0) {
            e.vx = e.facing * 480;
            e.attackCd = 1.4;
          } else if (e.phase === 1) {
            e.vy = -620;
            e.vx = e.facing * 260;
            e.attackCd = 1.5;
          } else {
            for (const ang of [-0.25, 0, 0.25]) {
              const dirX = Math.cos(ang) * e.facing;
              const dirY = Math.sin(ang) - 0.15;
              this.fireEnemyProjectile(e, dirX, dirY, 330, e.dmg * 0.85, '#fb7185', 13);
            }
            e.attackCd = 1.6;
          }
        }
      } else if (e.type === 'stormTurret') {
        // Boss 2: Floating spread barrage
        e.hoverPhase += dt * 1.8;
        e.x = CANVAS_W / 2 - e.w / 2 + Math.sin(e.hoverPhase) * 280;
        e.y = 145 + Math.cos(e.hoverPhase * 1.6) * 45;
        if (e.attackCd <= 0) {
          e.phase = (e.phase + 1) % 2;
          const count = this.selectedDiff === 'nightmare' ? 5 : 3;
          const baseAng = Math.atan2(dy, dx);
          for (let k = 0; k < count; k++) {
            const offset = (k - (count - 1) / 2) * 0.26;
            this.fireEnemyProjectile(e, Math.cos(baseAng + offset), Math.sin(baseAng + offset), 320, e.dmg * 0.8, '#a78bfa', 12);
          }
          e.attackCd = 1.45 / this.diff.projSpeed;
        }
      } else if (e.type === 'sigmaBlade') {
        // Final Boss: Fast rival slasher + crescent waves
        if (e.attackCd <= 0) {
          e.phase = (e.phase + 1) % 3;
          if (e.phase === 0) {
            e.vx = e.facing * 590;
            e.attackCd = 1.05;
          } else if (e.phase === 1) {
            e.vy = -560;
            e.vx = e.facing * 320;
            this.fireEnemyProjectile(e, dx / dist, dy / dist, 420, e.dmg, '#fb7185', 16);
            e.attackCd = 1.2;
          } else {
            this.fireEnemyProjectile(e, e.facing, 0, 460, e.dmg, '#fde047', 18);
            this.fireEnemyProjectile(e, e.facing, -0.22, 420, e.dmg * 0.85, '#fb7185', 14);
            e.attackCd = 1.15;
          }
        } else {
          e.vx += (e.facing * 160 - e.vx) * Math.min(1, dt * 4);
        }
      }
    }

    fireEnemyProjectile(e, nx, ny, speed, dmg, color, size = 10) {
      const spd = speed * this.diff.projSpeed;
      this.projectiles.push({
        owner: 'enemy',
        kind: 'orb',
        x: e.x + e.w / 2 - size / 2,
        y: e.y + e.h / 2 - size / 2,
        w: size,
        h: size,
        vx: nx * spd,
        vy: ny * spd,
        dmg: Math.round(dmg),
        pierce: false,
        hitIds: new Set(),
        life: 3.0,
        color
      });
    }

    updateProjectiles(dt) {
      const p = this.player;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        // Frozen Orb radial shard emitter
        if (pr.kind === 'frozenOrb') {
          pr.emitTimer -= dt;
          if (pr.emitTimer <= 0) {
            pr.emitTimer = 0.13;
            pr.emitAngle += 0.95;
            for (let k = 0; k < 2; k++) {
              const ang = pr.emitAngle + k * Math.PI;
              this.projectiles.push({
                owner: 'player',
                kind: 'iceShard',
                x: pr.x + pr.w / 2 - 5,
                y: pr.y + pr.h / 2 - 5,
                w: 10,
                h: 10,
                vx: Math.cos(ang) * 430,
                vy: Math.sin(ang) * 430,
                dmg: 16,
                stun: 0.45,
                pierce: false,
                hitIds: new Set(),
                life: 0.75,
                color: '#bae6fd'
              });
            }
          }
          if (pr.life <= 0) {
            this.spawnBurst(pr.x + pr.w / 2, pr.y + pr.h / 2, '#67e8f9', 18);
            for (let k = 0; k < 8; k++) {
              const ang = (Math.PI * 2 / 8) * k;
              this.projectiles.push({
                owner: 'player',
                kind: 'iceShard',
                x: pr.x + pr.w / 2 - 5,
                y: pr.y + pr.h / 2 - 5,
                w: 10,
                h: 10,
                vx: Math.cos(ang) * 460,
                vy: Math.sin(ang) * 460,
                dmg: 22,
                stun: 0.9,
                pierce: false,
                hitIds: new Set(),
                life: 0.7,
                color: '#38bdf8'
              });
            }
          }
        }

        if (pr.life <= 0 || pr.x < -60 || pr.x > CANVAS_W + 60 || pr.y < -60 || pr.y > CANVAS_H + 60) {
          this.projectiles.splice(i, 1);
          continue;
        }

        if (pr.owner === 'player') {
          let consumed = false;
          for (let j = this.enemies.length - 1; j >= 0; j--) {
            const e = this.enemies[j];
            if (pr.hitIds.has(e.id)) continue;
            if (aabb(pr, e)) {
              pr.hitIds.add(e.id);
              const isNormalBuster = pr.kind === 'buster';
              this.damageEnemy(e, pr.dmg, Math.sign(pr.vx) * 90, 0, pr.stun || 0, isNormalBuster);
              if (!pr.pierce) {
                consumed = true;
                break;
              }
            }
          }
          if (!consumed) {
            for (let c = this.capsules.length - 1; c >= 0; c--) {
              if (aabb(pr, this.capsules[c])) {
                this.breakCapsule(c);
                if (!pr.pierce) {
                  consumed = true;
                  break;
                }
              }
            }
          }
          if (consumed) this.projectiles.splice(i, 1);
        } else {
          if (aabb(pr, p)) {
            this.hurtPlayer(pr.dmg, pr.x + pr.w / 2);
            this.projectiles.splice(i, 1);
          }
        }
      }
    }

    updateItems(dt) {
      const p = this.player;
      const magnetLv = this.getPartLevel('magnet');
      const magnetRange = magnetLv === 1 ? 150 : magnetLv === 2 ? 290 : magnetLv >= 3 ? 1200 : 52;

      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.life -= dt;
        if (it.life <= 0) {
          this.items.splice(i, 1);
          continue;
        }

        const dx = (p.x + p.w / 2) - (it.x + it.w / 2);
        const dy = (p.y + p.h / 2) - (it.y + it.h / 2);
        const dist = Math.hypot(dx, dy) || 1;

        if (dist < magnetRange) {
          it.vx = (dx / dist) * 440;
          it.vy = (dy / dist) * 440;
        } else {
          it.vy = Math.min(MAX_FALL, it.vy + GRAVITY * 0.7 * dt);
          it.vx *= 0.94;
        }

        it.x += it.vx * dt;
        it.y += it.vy * dt;
        if (it.y + it.h >= GROUND_Y) {
          it.y = GROUND_Y - it.h;
          it.vy = 0;
        }

        if (aabb(it, p)) {
          this.applyItemPickup(it);
          this.items.splice(i, 1);
        }
      }
    }

    applyItemPickup(it) {
      const p = this.player;
      this.sfx.pickup();
      if (it.kind === 'hpSmall' || it.kind === 'hpBig') {
        const amt = it.kind === 'hpBig' ? 50 : 20;
        p.hp = Math.min(p.maxHp, p.hp + amt);
        this.addFloatText(p.x + p.w / 2, p.y - 10, `+${amt} HP`, '#4ade80', 1.05);
      } else if (it.kind === 'spCell') {
        p.sp = Math.min(p.maxSp, p.sp + 35);
        this.addFloatText(p.x + p.w / 2, p.y - 10, '+35 SP', '#38bdf8', 1.05);
      } else if (it.kind === 'tpSmall' || it.kind === 'tpGold') {
        const base = it.kind === 'tpGold' ? 50 : 10;
        const val = Math.round(base * this.diff.tpMult);
        this.runTp += val;
        this.store.addTp(val);
        this.addFloatText(p.x + p.w / 2, p.y - 10, `+${val} TP`, '#fbbf24', 1.15);
      } else if (it.kind === 'overdrive') {
        p.overdriveTimer = 8.0;
        this.addFloatText(p.x + p.w / 2, p.y - 14, 'OVERDRIVE!', '#fb7185', 1.25);
      }
    }

    // =========================================================================
    // 11. WAVE PROGRESSION & UPGRADE PART SELECTION
    // =========================================================================
    handleWaveCleared() {
      const sector = SECTORS[this.sectorIdx];
      const isLastWaveOfSector = this.waveIdx >= sector.waves.length - 1;
      const isFinalSector = this.sectorIdx >= SECTORS.length - 1;

      // Bonus TP for clearing wave
      const bonusTp = Math.round((isLastWaveOfSector ? 40 : 18) * this.diff.tpMult);
      this.runTp += bonusTp;
      this.store.addTp(bonusTp);
      this.score += isLastWaveOfSector ? 1000 : 400;

      if (isLastWaveOfSector && isFinalSector) {
        this.finishRun(true);
        return;
      }

      // Open Upgrade Part Pick modal
      this.openUpgradePick(sector.id, this.waveIdx + 1, bonusTp);
    }

    openUpgradePick(sectorNum, waveNum, bonusTp) {
      const p = this.player;
      // Pool: all parts that are either not Lv.3 yet (equipped same part < 3, or different part for slot)
      const candidates = UPGRADE_PARTS.filter((part) => {
        const eq = p.parts[part.slot];
        return !(eq && eq.id === part.id && eq.level >= 3);
      });

      // Pick 3 unique
      const shuffled = [...candidates].sort(() => Math.random() - 0.5);
      this.upgradeChoices = shuffled.slice(0, 3);

      this.el.upgradeSub.textContent = `SECTOR ${sectorNum} - WAVE ${waveNum} CLEAR! (+${bonusTp} TP)`;
      this.el.upgradeTp.textContent = String(this.store.data.tp);
      this.el.upgradeGrid.innerHTML = '';

      this.upgradeChoices.forEach((part) => {
        const eq = p.parts[part.slot];
        const isUpgrade = eq && eq.id === part.id;
        const nextLv = isUpgrade ? eq.level + 1 : 1;
        const actionLabel = isUpgrade ? `Lv.${eq.level} → Lv.${nextLv} 강화` : (eq ? `교체 (Lv.1)` : `신규 장착 (Lv.1)`);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'upgrade-card';
        btn.innerHTML = `
          <div class="up-slot-row">
            <span class="up-slot">${part.slot.toUpperCase()}</span>
            <span class="up-lv">${actionLabel}</span>
          </div>
          <div class="up-name" style="color:${part.accent}">${part.name}</div>
          <div class="up-desc">${part.levels[nextLv - 1]}</div>
        `;
        btn.addEventListener('click', () => this.selectUpgradePart(part, nextLv));
        this.el.upgradeGrid.appendChild(btn);
      });

      this.setState('UPGRADE_PICK');
      this.sfx.unlock();
    }

    selectUpgradePart(part, nextLv) {
      const p = this.player;
      p.parts[part.slot] = { id: part.id, level: nextLv, name: part.name, accent: part.accent };

      // Recalculate Max HP (Ceramic Armor + Overload Shield passive)
      this.syncPlayerUnlocks();
      const waveHeal = 15 + (this.hasPassive('nanoRepair') ? 15 : 0);
      p.hp = Math.min(p.maxHp, p.hp + waveHeal);

      if (part.id === 'reactive' && nextLv >= 3) {
        p.shieldReady = true;
      }

      // Advance wave/sector
      const sector = SECTORS[this.sectorIdx];
      if (this.waveIdx + 1 < sector.waves.length) {
        this.startWave(this.sectorIdx, this.waveIdx + 1);
      } else {
        this.startWave(this.sectorIdx + 1, 0);
      }

      this.setState('PLAYING');
      this.refreshHudDom();
      this.sfx.pickup();
    }

    finishRun(victory) {
      if (victory) {
        const clearBonus = Math.round(90 * this.diff.tpMult);
        this.runTp += clearBonus;
        this.store.addTp(clearBonus);
        this.score += 2500;
        this.sfx.victory();
      } else {
        this.sfx.defeat();
      }

      this.store.recordRun(this.selectedDiff, victory, this.score, this.runTime);

      this.el.resultKicker.textContent = victory ? 'MISSION COMPLETE' : 'CRITICAL FAILURE';
      this.el.resultTitle.textContent = victory ? 'MISSION CLEAR!' : 'SYSTEM DOWN';
      this.el.resultTitle.style.color = victory ? '#4ade80' : '#fb7185';
      this.el.resultDesc.textContent = victory
        ? `${this.diff.label} 난이도의 모든 섹터를 제압했습니다! 누적 TP로 특수능력을 해제해 보세요.`
        : `전투 불능 상태가 되었지만 획득한 TP는 모두 보관됩니다. TECH LAB에서 능력을 강화하고 재도전하세요.`;

      this.el.resultStats.innerHTML = `
        <div class="stat-item"><span>난이도</span><strong>${this.diff.label} (${this.diff.koLabel})</strong></div>
        <div class="stat-item"><span>도달 지점</span><strong>SECTOR ${this.sectorIdx + 1} · WAVE ${this.waveIdx + 1}</strong></div>
        <div class="stat-item"><span>최종 점수</span><strong>${this.score.toLocaleString()}</strong></div>
        <div class="stat-item"><span>최대 콤보</span><strong>${this.maxCombo} HIT</strong></div>
        <div class="stat-item"><span>이번 획득 TP</span><strong style="color:#fbbf24">+${this.runTp} TP</strong></div>
        <div class="stat-item"><span>클리어 타임</span><strong>${formatTime(this.runTime)}</strong></div>
      `;
      this.el.resultTp.textContent = String(this.store.data.tp);

      this.scoreRunId += 1;
      this.resetScoreSaveUI();
      this.refreshTitleUi();
      this.setState('RESULT');
    }

    // =========================================================================
    // 12. VFX & DOM HUD SYNC
    // =========================================================================
    triggerShake(duration, intensity) {
      this.shakeTimer = Math.max(this.shakeTimer, duration);
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }

    spawnBurst(x, y, color, count = 8) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = randRange(70, 290);
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          size: randRange(3, 6),
          color,
          life: randRange(0.22, 0.5),
          maxLife: 0.5
        });
      }
    }

    addFloatText(x, y, text, color = '#f8fafc', scale = 1) {
      this.floatTexts.push({ x, y, text, color, scale, life: 0.85, maxLife: 0.85 });
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 450 * dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.life -= dt;
        ft.y -= 42 * dt;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const af = this.afterimages[i];
        af.alpha -= dt * 3.4;
        if (af.alpha <= 0) this.afterimages.splice(i, 1);
      }
    }

    refreshHudDom() {
      this.el.hudTp.textContent = String(this.store.data.tp);

      // Armor parts slots
      const slots = this.el.partsHud.querySelectorAll('.slot-box');
      slots.forEach((box) => {
        const slot = box.dataset.slot;
        const eq = this.player?.parts[slot];
        box.classList.toggle('is-equipped', Boolean(eq));
        box.querySelector('.slot-val').textContent = eq ? `${eq.name} Lv.${eq.level}` : '미장착';
      });

      // Special abilities status (Active Passives count chip + 6 equipped E/R/A/S/D/F slots)
      const unlocks = this.store.data.unlocks;
      const equipped = this.store.data.equippedSlots;

      const dedicatedCount = SPECIAL_ABILITIES.filter((ab) => ab.passive && unlocks[ab.id]).length;
      const standbyCount = SPECIAL_ABILITIES.filter((ab) => !ab.passive && unlocks[ab.id] && !this.store.getSlotForAbility(ab.id)).length;
      const totalPassives = dedicatedCount + standbyCount;

      const passiveChip = `<div class="skill-chip ${totalPassives > 0 ? 'is-ready' : 'is-locked'}" title="전용 패시브 ${dedicatedCount}개 + 미장착 전환 패시브 ${standbyCount}개"><div class="sk-top"><span>패시브</span><span>${totalPassives > 0 ? `${totalPassives} ON` : '0'}</span></div><div class="sk-name">${standbyCount > 0 ? `✦대기+${standbyCount}` : (unlocks.airThruster ? '더블점프' : '미해금')}</div></div>`;

      const slotChips = SKILL_SLOTS.map((slotKey) => {
        const abId = equipped[slotKey];
        const ab = abId ? SPECIAL_ABILITIES.find((a) => a.id === abId) : null;
        if (!ab || !unlocks[ab.id]) {
          return `<div class="skill-chip is-locked"><div class="sk-top"><span>${slotKey}</span><span>미장착</span></div><div class="sk-name">빈 슬롯</div></div>`;
        }
        const cd = this.player ? (this.player.skillCds[ab.id] || 0) : 0;
        const hasSp = !this.player || this.player.sp >= ab.spCost;
        let cls = '';
        let status = `SP${ab.spCost}`;
        if (cd > 0) {
          cls = 'is-cd';
          status = `${cd.toFixed(1)}s`;
        } else if (hasSp) {
          cls = 'is-ready';
        }
        return `<div class="skill-chip ${cls}"><div class="sk-top"><span>${slotKey}</span><span>${status}</span></div><div class="sk-name">${ab.shortName}</div></div>`;
      }).join('');

      this.el.skillsHud.innerHTML = passiveChip + slotChips;

      // Sync mobile touch skill buttons
      SKILL_SLOTS.forEach((slotKey) => {
        const btn = this.el.touchSkills[slotKey];
        if (!btn) return;
        const abId = equipped[slotKey];
        const ab = abId ? SPECIAL_ABILITIES.find((a) => a.id === abId) : null;
        const active = Boolean(ab && unlocks[ab.id]);
        btn.classList.toggle('is-locked', !active);
        btn.textContent = active ? `${slotKey}:${ab.shortName.slice(0, 3)}` : slotKey;
      });
    }

    // =========================================================================
    // 13. RETRO CANVAS RENDERER
    // =========================================================================
    render() {
      const ctx = this.ctx;
      const sector = SECTORS[this.sectorIdx] || SECTORS[0];

      ctx.save();
      if (this.shakeTimer > 0) {
        const sx = randRange(-this.shakeIntensity, this.shakeIntensity);
        const sy = randRange(-this.shakeIntensity, this.shakeIntensity);
        ctx.translate(sx, sy);
      }

      // 1. Background gradient & Parallax Cyber Grid
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      grad.addColorStop(0, sector.bgTop);
      grad.addColorStop(1, sector.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Distant city pillars
      ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
      const offset1 = (this.bgScroll * 0.3) % 160;
      for (let x = -160; x < CANVAS_W + 160; x += 160) {
        ctx.fillRect(x - offset1, 180, 70, 300);
        ctx.fillRect(x + 84 - offset1, 240, 48, 240);
      }

      // Grid lines
      ctx.strokeStyle = sector.gridColor;
      ctx.lineWidth = 1;
      const gOff = this.bgScroll % 48;
      for (let x = -gOff; x < CANVAS_W; x += 48) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, GROUND_Y); ctx.stroke();
      }
      for (let y = 48; y < GROUND_Y; y += 48) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke();
      }

      // 2. Ground & Platforms
      ctx.fillStyle = '#0b1324';
      ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
      ctx.fillStyle = sector.platColor;
      ctx.fillRect(0, GROUND_Y, CANVAS_W, 4);
      // Hazard stripes on floor
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let x = 0; x < CANVAS_W; x += 40) {
        ctx.fillRect(x, GROUND_Y + 12, 20, 6);
      }

      PLATFORMS.forEach((pl) => {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
        ctx.fillStyle = sector.platColor;
        ctx.fillRect(pl.x, pl.y, pl.w, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(pl.x + 8, pl.y + 7, pl.w - 16, 3);
      });

      // 3. Corpses (for Corpse Explosion) & Hazards (Flame, PsiStorm, Meteor, FlashBeam, Nuke)
      this.corpses.forEach((c) => {
        ctx.save();
        ctx.globalAlpha = Math.min(0.85, c.life * 0.4);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      });

      this.hazards.forEach((h) => {
        if (h.kind === 'flame') {
          ctx.fillStyle = `rgba(249, 115, 22, ${Math.min(0.9, h.timer)})`;
          ctx.fillRect(h.x, h.y, h.w, h.h);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(h.x + 6, h.y + 2, h.w - 12, 5);
        } else if (h.kind === 'psiStorm') {
          ctx.save();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.fillRect(h.x, h.y, h.w, h.h);
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 2;
          for (let b = 0; b < 4; b++) {
            const bx = h.x + randRange(12, h.w - 12);
            ctx.beginPath();
            ctx.moveTo(bx, h.y);
            ctx.lineTo(bx + randRange(-18, 18), h.y + h.h * 0.45);
            ctx.lineTo(bx + randRange(-18, 18), h.y + h.h);
            ctx.stroke();
          }
          ctx.restore();
        } else if (h.kind === 'meteorFall') {
          const prog = 1 - Math.max(0, h.timer / h.maxTimer);
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(h.x, GROUND_Y - 4, 72 * (0.4 + prog * 0.6), 14, 0, 0, Math.PI * 2);
          ctx.stroke();
          // Falling fireball
          const my = -40 + prog * (GROUND_Y + 20);
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(h.x, my, 32, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(h.x, my, 16, 0, Math.PI * 2);
          ctx.fill();
        } else if (h.kind === 'flashBeam') {
          const ratio = Math.max(0, h.timer / h.maxTimer);
          ctx.save();
          ctx.globalAlpha = ratio;
          ctx.fillStyle = '#f97316';
          ctx.fillRect(h.x, h.y, h.w, h.h);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(h.x, h.y + 14, h.w, h.h - 28);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(h.x, h.y + 24, h.w, h.h - 48);
          ctx.restore();
        } else if (h.kind === 'nukeTarget') {
          const pulse = 0.5 + Math.sin(h.timer * 24) * 0.5;
          ctx.save();
          ctx.strokeStyle = `rgba(239, 68, 68, ${0.45 + pulse * 0.5})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(h.x, 0);
          ctx.lineTo(h.x, GROUND_Y);
          ctx.stroke();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(h.x, GROUND_Y - 8, 8 + pulse * 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });

      // Blessed Hammers (Golden spinning projectiles)
      this.hammers.forEach((hm) => {
        ctx.save();
        ctx.translate(hm.x + 13, hm.y + 13);
        ctx.rotate(hm.angle * 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-12, -6, 24, 12);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(-4, -12, 8, 24);
        ctx.restore();
      });

      // 4. Item Capsules
      this.capsules.forEach((c) => {
        const bobY = Math.sin(this.runTime * 4 + c.bob) * 3;
        ctx.fillStyle = '#334155';
        ctx.fillRect(c.x, c.y + bobY, c.w, c.h);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        ctx.strokeRect(c.x + 1, c.y + bobY + 1, c.w - 2, c.h - 2);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(c.x + 9, c.y + bobY + 10, 12, 12);
      });

      // 5. Field Items
      this.items.forEach((it) => {
        if (it.life < 2.2 && Math.floor(it.life * 10) % 2 === 0) return;
        const colors = {
          hpSmall: '#4ade80',
          hpBig: '#22c55e',
          spCell: '#38bdf8',
          tpSmall: '#fbbf24',
          tpGold: '#fde047',
          overdrive: '#fb7185'
        };
        const labels = { hpSmall: '+', hpBig: '++', spCell: 'E', tpSmall: 'P', tpGold: 'P+', overdrive: '⚡' };
        ctx.fillStyle = colors[it.kind] || '#fff';
        ctx.fillRect(it.x, it.y, it.w, it.h);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(it.x, it.y, it.w, it.h);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(labels[it.kind], it.x + it.w / 2, it.y + 15);
      });

      // 6. Afterimages
      this.afterimages.forEach((af) => {
        ctx.globalAlpha = Math.max(0, af.alpha);
        ctx.fillStyle = af.color;
        ctx.fillRect(af.x, af.y, af.w, af.h);
      });
      ctx.globalAlpha = 1;

      // 7. Enemies
      this.enemies.forEach((e) => this.drawEnemy(ctx, e));

      // 8. Player
      if (this.player) this.drawPlayer(ctx, this.player);

      // 9. Saber / Shockwave Hitbox Visuals
      this.hitboxes.forEach((hb) => this.drawHitboxVfx(ctx, hb));

      // 10. Projectiles
      this.projectiles.forEach((pr) => {
        ctx.fillStyle = pr.color;
        if (pr.kind === 'plasmaWave') {
          ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(pr.x + 8, pr.y + 6, pr.w - 16, pr.h - 12);
        } else if (pr.kind === 'frozenOrb') {
          ctx.beginPath();
          ctx.arc(pr.x + pr.w / 2, pr.y + pr.h / 2, pr.w / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(pr.x + pr.w / 2, pr.y + pr.h / 2, pr.w / 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'swordWave') {
          ctx.beginPath();
          ctx.arc(pr.x + pr.w / 2, pr.y + pr.h / 2, pr.h / 2, -Math.PI / 2, Math.PI / 2, pr.vx < 0);
          ctx.fill();
        } else {
          ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(pr.x + 2, pr.y + 2, Math.max(2, pr.w - 4), Math.max(2, pr.h - 4));
        }
      });

      // 11. Particles & Floating Texts
      this.particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      });
      ctx.globalAlpha = 1;

      this.floatTexts.forEach((ft) => {
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = `900 ${Math.round(14 * ft.scale)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#020617';
        ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      });
      ctx.globalAlpha = 1;

      // 12. Flash & Boss Warning Banner
      if (this.flashAlpha > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${this.flashAlpha})`;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }

      if (this.warningTimer > 0) {
        const pulse = 0.55 + Math.sin(this.warningTimer * 18) * 0.35;
        ctx.fillStyle = `rgba(225, 29, 72, ${pulse * 0.65})`;
        ctx.fillRect(0, CANVAS_H / 2 - 42, CANVAS_W, 84);
        ctx.font = '900 32px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(this.warningText, CANVAS_W / 2, CANVAS_H / 2 + 11);
      }

      // 13. Classic Rockman Vertical HUD Overlay
      if (this.player) this.drawCanvasHud(ctx);

      ctx.restore();
    }

    drawPlayer(ctx, p) {
      if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 24) % 2 === 0 && p.phantomTimer <= 0) {
        ctx.globalAlpha = 0.45;
      }

      const headColor = p.parts.head ? p.parts.head.accent : '#38bdf8';
      const bodyColor = p.parts.body ? p.parts.body.accent : '#2563eb';
      const armColor = p.parts.arm ? p.parts.arm.accent : '#60a5fa';
      const footColor = p.parts.foot ? p.parts.foot.accent : '#1d4ed8';

      // Reactive Shield bubble
      if (p.shieldReady) {
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 30, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Overdrive / Stimpack / Flash charge aura
      if (p.overdriveTimer > 0 || p.stimTimer > 0) {
        ctx.strokeStyle = p.stimTimer > 0 ? 'rgba(249, 115, 22, 0.9)' : 'rgba(251, 113, 133, 0.85)';
        ctx.lineWidth = 3;
        ctx.strokeRect(p.x - 4, p.y - 4, p.w + 8, p.h + 8);
      }
      if (p.flashChargeTimer > 0) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.65)';
        ctx.beginPath();
        ctx.arc(p.facing > 0 ? p.x + p.w + 10 : p.x - 10, p.y + 22, 14 + Math.sin(p.animTime * 40) * 5, 0, Math.PI * 2);
        ctx.fill();
      }

      const cx = p.x + p.w / 2;
      const runBob = p.onGround && Math.abs(p.vx) > 20 ? Math.sin(p.animTime * 18) * 3 : 0;

      // Legs / Boots
      ctx.fillStyle = footColor;
      ctx.fillRect(p.x + 4, p.y + 32 + runBob * 0.5, 10, 14 - runBob * 0.5);
      ctx.fillRect(p.x + p.w - 14, p.y + 32 - runBob * 0.5, 10, 14 + runBob * 0.5);

      // Torso Armor
      ctx.fillStyle = bodyColor;
      ctx.fillRect(p.x + 5, p.y + 16, p.w - 10, 18);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(cx - 4, p.y + 20, 8, 6); // chest core

      // Helmet
      ctx.fillStyle = headColor;
      ctx.fillRect(p.x + 4, p.y, p.w - 8, 17);
      // Visor / Face
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(p.facing > 0 ? p.x + 15 : p.x + 5, p.y + 5, 14, 7);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(p.facing > 0 ? p.x + 22 : p.x + 7, p.y + 7, 5, 3);

      // Arm / Buster / Saber Hilt
      ctx.fillStyle = armColor;
      const armX = p.facing > 0 ? p.x + p.w - 6 : p.x - 4;
      ctx.fillRect(armX, p.y + 18, 10, 10);

      ctx.globalAlpha = 1;
    }

    drawEnemy(ctx, e) {
      ctx.save();
      if (e.hurtFlash > 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(e.x, e.y, e.w, e.h);
        ctx.restore();
        return;
      }

      // Elite outline
      if (e.isElite) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.strokeRect(e.x - 3, e.y - 3, e.w + 6, e.h + 6);
      }

      const palette = {
        metguard: '#eab308',
        hoverdrone: '#38bdf8',
        bladerunner: '#f43f5e',
        heavycannon: '#f97316',
        guardCrusher: '#ef4444',
        stormTurret: '#a855f7',
        sigmaBlade: '#ec4899'
      };

      ctx.fillStyle = palette[e.type] || '#ef4444';
      ctx.fillRect(e.x, e.y, e.w, e.h);

      // Mechanical eye / visor
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(e.x + 5, e.y + 8, e.w - 10, 10);
      ctx.fillStyle = e.isBoss ? '#fde047' : '#fb7185';
      const eyeX = e.facing > 0 ? e.x + e.w - 14 : e.x + 7;
      ctx.fillRect(eyeX, e.y + 10, 7, 6);

      // Metguard shield
      if (e.shielded) {
        ctx.fillStyle = '#94a3b8';
        const sx = e.facing > 0 ? e.x + e.w - 3 : e.x - 5;
        ctx.fillRect(sx, e.y + 4, 8, e.h - 6);
      }

      // Stun sparks
      if (e.stunTimer > 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(e.x - 2, e.y - 2, e.w + 4, e.h + 4);
      }

      // Small enemy HP bar
      if (!e.isBoss && e.hp < e.maxHp) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(e.x, e.y - 8, e.w, 4);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(e.x, e.y - 8, e.w * (e.hp / e.maxHp), 4);
      }
      ctx.restore();
    }

    drawHitboxVfx(ctx, hb) {
      const ratio = Math.max(0, hb.timer / hb.maxTimer);
      ctx.save();
      ctx.globalAlpha = ratio * 0.9;
      if (hb.kind === 'airSpin' || hb.kind === 'whirlwind') {
        ctx.strokeStyle = hb.kind === 'whirlwind' ? '#fbbf24' : '#22d3ee';
        ctx.lineWidth = hb.kind === 'whirlwind' ? 9 : 7;
        ctx.beginPath();
        ctx.arc(hb.x + hb.w / 2, hb.y + hb.h / 2, Math.min(hb.w, hb.h) / 2 - 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (hb.kind === 'blinkBurst' || hb.kind === 'corpseBlast') {
        ctx.fillStyle = hb.kind === 'blinkBurst' ? '#a78bfa' : '#ef4444';
        ctx.beginPath();
        ctx.arc(hb.x + hb.w / 2, hb.y + hb.h / 2, (hb.w / 2) * (1.15 - ratio * 0.35), 0, Math.PI * 2);
        ctx.fill();
      } else if (hb.kind === 'flashHit') {
        // Rendered by flashBeam hazard
      } else if (hb.kind === 'shockwave') {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(hb.x, hb.y + hb.h * (1 - ratio) * 0.6, hb.w, hb.h * ratio);
      } else {
        const bladeColor = hb.step === 3 ? '#fbbf24' : '#22d3ee';
        ctx.fillStyle = bladeColor;
        ctx.beginPath();
        const cx = hb.facing > 0 ? hb.x : hb.x + hb.w;
        const cy = hb.y + hb.h / 2;
        ctx.arc(cx, cy, Math.max(hb.w, hb.h) * 0.68, hb.facing > 0 ? -1.1 : Math.PI - 1.1, hb.facing > 0 ? 1.1 : Math.PI + 1.1);
        ctx.lineTo(cx, cy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawCanvasHud(ctx) {
      const p = this.player;
      // Classic Rockman Vertical Segmented HP & SP Bars
      const drawVerticalBar = (x, y, w, h, ratio, color, label) => {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.fillRect(x - 3, y - 3, w + 6, h + 22);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x - 3, y - 3, w + 6, h + 22);

        const segs = 16;
        const filled = Math.ceil(clamp(ratio, 0, 1) * segs);
        const segH = (h - (segs - 1) * 2) / segs;
        for (let i = 0; i < segs; i++) {
          const sy = y + h - (i + 1) * segH - i * 2;
          ctx.fillStyle = i < filled ? color : 'rgba(255,255,255,0.08)';
          ctx.fillRect(x, sy, w, segH);
        }
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, x + w / 2, y + h + 14);
      };

      const hpColor = p.hp / p.maxHp < 0.3 ? '#fb7185' : '#4ade80';
      drawVerticalBar(18, 18, 14, 130, p.hp / p.maxHp, hpColor, 'HP');
      drawVerticalBar(42, 18, 14, 130, p.sp / p.maxSp, '#38bdf8', 'SP');

      // Numeric HP/SP readout
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.ceil(p.hp)}/${p.maxHp}`, 66, 34);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`SP ${Math.floor(p.sp)}`, 66, 52);

      if (p.overdriveTimer > 0) {
        ctx.fillStyle = '#fb7185';
        ctx.fillText(`OVERDRIVE ${p.overdriveTimer.toFixed(1)}s`, 66, 70);
      }
      if (p.stimTimer > 0) {
        ctx.fillStyle = '#f97316';
        ctx.fillText(`STIMPACK ${p.stimTimer.toFixed(1)}s`, 66, p.overdriveTimer > 0 ? 88 : 70);
      }

      // Top-right Score & Combo
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 16px monospace';
      ctx.fillText(`SCORE ${this.score.toLocaleString()}`, CANVAS_W - 18, 32);

      if (this.combo >= 2) {
        const bonusPct = Math.min(50, Math.floor(this.combo / 10) * 10);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '900 20px system-ui, sans-serif';
        ctx.fillText(`${this.combo} COMBO${bonusPct > 0 ? ` (+${bonusPct}% TP)` : ''}`, CANVAS_W - 18, 58);
      }

      // Boss HP Bar at top center
      const boss = this.enemies.find((e) => e.isBoss);
      if (boss) {
        const bw = 380;
        const bx = (CANVAS_W - bw) / 2;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fillRect(bx - 6, 14, bw + 12, 34);
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx - 6, 14, bw + 12, 34);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(bx, 31, bw * clamp(boss.hp / boss.maxHp, 0, 1), 11);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`BOSS · ${boss.bossName}`, CANVAS_W / 2, 26);
      }
    }
  }

  // Boot
  window.addEventListener('DOMContentLoaded', () => {
    window.__megaSlash = new GameEngine();
  });
})();
