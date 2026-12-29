// 넷마블 맞고 룰 기반 48장 화투 덱 및 순수 게임 로직 엔진

export const MONTH_NAMES = {
  1: "송학", 2: "매조", 3: "벚꽃", 4: "흑싸리",
  5: "난초", 6: "모란", 7: "홍싸리", 8: "공산",
  9: "국진", 10: "단풍", 11: "오동", 12: "비"
};

export const MONTH_EMOJI = {
  1: "🌲", 2: "🐦", 3: "🌸", 4: "🌿",
  5: "🪻", 6: "🌺", 7: "🐗", 8: "🌕",
  9: "🍶", 10: "🍁", 11: "🌳", 12: "☔"
};

export function createDeck() {
  let id = 0;
  const make = (month, type, name, opts = {}) => ({
    id: id++,
    month,
    type, // "kwang" | "animal" | "ribbon" | "pi"
    name,
    tag: opts.tag || "",         // "hong" | "cheong" | "cho" | "bi"
    pi: opts.pi ?? (type === "pi" ? 1 : 0),
    isBi: !!opts.isBi,
    isGodori: !!opts.isGodori,
    isGukjin: !!opts.isGukjin,
    isBombDummy: false
  });

  const deck = [
    // 1월 송학
    make(1, "kwang", "송학 광"),
    make(1, "ribbon", "홍단", { tag: "hong" }),
    make(1, "pi", "피"),
    make(1, "pi", "피"),
    // 2월 매조
    make(2, "animal", "고도리", { isGodori: true }),
    make(2, "ribbon", "홍단", { tag: "hong" }),
    make(2, "pi", "피"),
    make(2, "pi", "피"),
    // 3월 벚꽃
    make(3, "kwang", "벚꽃 광"),
    make(3, "ribbon", "홍단", { tag: "hong" }),
    make(3, "pi", "피"),
    make(3, "pi", "피"),
    // 4월 흑싸리
    make(4, "animal", "고도리", { isGodori: true }),
    make(4, "ribbon", "초단", { tag: "cho" }),
    make(4, "pi", "피"),
    make(4, "pi", "피"),
    // 5월 난초
    make(5, "animal", "난초 열끗"),
    make(5, "ribbon", "초단", { tag: "cho" }),
    make(5, "pi", "피"),
    make(5, "pi", "피"),
    // 6월 모란
    make(6, "animal", "나비 열끗"),
    make(6, "ribbon", "청단", { tag: "cheong" }),
    make(6, "pi", "피"),
    make(6, "pi", "피"),
    // 7월 홍싸리
    make(7, "animal", "멧돼지 열끗"),
    make(7, "ribbon", "초단", { tag: "cho" }),
    make(7, "pi", "피"),
    make(7, "pi", "피"),
    // 8월 공산
    make(8, "kwang", "공산 광"),
    make(8, "animal", "고도리", { isGodori: true }),
    make(8, "pi", "피"),
    make(8, "pi", "피"),
    // 9월 국진 (열끗 또는 쌍피 전환 가능)
    make(9, "animal", "국진", { isGukjin: true, pi: 2 }),
    make(9, "ribbon", "청단", { tag: "cheong" }),
    make(9, "pi", "피"),
    make(9, "pi", "피"),
    // 10월 단풍
    make(10, "animal", "사슴 열끗"),
    make(10, "ribbon", "청단", { tag: "cheong" }),
    make(10, "pi", "피"),
    make(10, "pi", "피"),
    // 11월 오동
    make(11, "kwang", "오동 광"),
    make(11, "pi", "쌍피", { pi: 2 }),
    make(11, "pi", "피"),
    make(11, "pi", "피"),
    // 12월 비
    make(12, "kwang", "비광", { isBi: true }),
    make(12, "animal", "제비 열끗"),
    make(12, "ribbon", "비띠", { tag: "bi" }),
    make(12, "pi", "쌍피", { pi: 2 })
  ];
  return deck;
}

function shuffle(arr) {
  const a = [...arr];
  const buf = new Uint32Array(a.length);
  crypto.getRandomValues(buf);
  for (let i = a.length - 1; i > 0; i--) {
    const j = buf[i] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function hasFourSameMonth(cards) {
  const count = {};
  for (const c of cards) {
    count[c.month] = (count[c.month] || 0) + 1;
    if (count[c.month] >= 4) return true;
  }
  return false;
}

function emptyPlayer() {
  return {
    hand: [],
    captured: [],
    goCount: 0,
    lastGoScore: 0,
    shakeMult: 1,
    shakenMonths: [],
    gukjinAsPi: false
  };
}

export function createInitialGame() {
  let deck, p1Hand, p2Hand, field;
  // 바닥 4장 같은 월(총통) 방지
  for (let tries = 0; tries < 20; tries++) {
    const all = shuffle(createDeck());
    p1Hand = all.slice(0, 10);
    p2Hand = all.slice(10, 20);
    field = all.slice(20, 28);
    deck = all.slice(28);
    if (!hasFourSameMonth(field)) break;
  }
  const sortHand = h => h.sort((a, b) => a.month - b.month || a.id - b.id);
  const p1 = emptyPlayer(); p1.hand = sortHand(p1Hand);
  const p2 = emptyPlayer(); p2.hand = sortHand(p2Hand);

  return {
    turn: 1, // 1 or 2
    phase: "playing", // "playing" | "pick_field_hand" | "pick_field_deck" | "go_stop" | "finished"
    players: { 1: p1, 2: p2 },
    field,
    deck,
    pending: null, // { handCard, handMatched, handHadTwo, pendingCapture, matches, deckCard }
    winner: 0,     // 0: 없음/나가리, 1, 2
    resultText: "",
    lastEvent: "게임을 시작합니다! 1P 선공입니다.",
    lastFlipped: null,
    lastPlayed: null
  };
}

function other(turn) { return turn === 1 ? 2 : 1; }

export function partitionCaptured(player) {
  const kwang = [], animal = [], ribbon = [], pi = [];
  for (const c of player.captured) {
    if (c.isGukjin && player.gukjinAsPi) pi.push(c);
    else if (c.type === "kwang") kwang.push(c);
    else if (c.type === "animal") animal.push(c);
    else if (c.type === "ribbon") ribbon.push(c);
    else pi.push(c);
  }
  return { kwang, animal, ribbon, pi };
}

export function calcBaseScore(player) {
  const { kwang, animal, ribbon, pi } = partitionCaptured(player);
  const details = [];
  let score = 0;

  // 광
  const kwangCount = kwang.length;
  const hasBi = kwang.some(c => c.isBi);
  let kwangScore = 0;
  if (kwangCount === 5) kwangScore = 15;
  else if (kwangCount === 4) kwangScore = 4;
  else if (kwangCount === 3) kwangScore = hasBi ? 2 : 3;
  if (kwangScore > 0) {
    score += kwangScore;
    details.push(`${kwangCount === 3 && hasBi ? "비삼광" : kwangCount + "광"} +${kwangScore}`);
  }

  // 열끗 & 고도리
  const animalCount = animal.length;
  const hasGodori = [2, 4, 8].every(m => animal.some(c => c.month === m && c.isGodori));
  if (hasGodori) { score += 5; details.push("고도리 +5"); }
  if (animalCount >= 5) {
    const s = animalCount - 4;
    score += s;
    details.push(`열끗(${animalCount}장) +${s}`);
  }

  // 띠 & 홍단/청단/초단
  const ribbonCount = ribbon.length;
  const hong = ribbon.filter(c => c.tag === "hong").length === 3;
  const cheong = ribbon.filter(c => c.tag === "cheong").length === 3;
  const cho = ribbon.filter(c => c.tag === "cho").length === 3;
  if (hong) { score += 3; details.push("홍단 +3"); }
  if (cheong) { score += 3; details.push("청단 +3"); }
  if (cho) { score += 3; details.push("초단 +3"); }
  if (ribbonCount >= 5) {
    const s = ribbonCount - 4;
    score += s;
    details.push(`띠(${ribbonCount}장) +${s}`);
  }

  // 피
  const piCount = pi.reduce((sum, c) => sum + (c.isGukjin ? 2 : c.pi || 1), 0);
  let piScore = 0;
  if (piCount >= 10) {
    piScore = piCount - 9;
    score += piScore;
    details.push(`피(${piCount}) +${piScore}`);
  }

  return {
    score,
    kwangScore,
    piScore,
    kwangCount,
    animalCount,
    ribbonCount,
    piCount,
    details
  };
}

export function calcFinalScore(winnerPlayer, loserPlayer) {
  const w = calcBaseScore(winnerPlayer);
  const l = calcBaseScore(loserPlayer);
  let points = w.score;
  const tags = [...w.details];

  if (winnerPlayer.goCount === 1) { points += 1; tags.push("1고 +1"); }
  else if (winnerPlayer.goCount === 2) { points += 2; tags.push("2고 +2"); }

  let mult = 1;
  if (winnerPlayer.goCount >= 3) {
    const m = Math.pow(2, winnerPlayer.goCount - 2);
    mult *= m;
    tags.push(`${winnerPlayer.goCount}고 ×${m}`);
  }
  if (winnerPlayer.shakeMult > 1) {
    mult *= winnerPlayer.shakeMult;
    tags.push(`흔들기/폭탄 ×${winnerPlayer.shakeMult}`);
  }
  if (w.piScore > 0 && l.piCount <= 7) {
    mult *= 2;
    tags.push("피박 ×2");
  }
  if (w.kwangScore > 0 && l.kwangCount === 0) {
    mult *= 2;
    tags.push("광박 ×2");
  }
  if (w.animalCount >= 7) {
    mult *= 2;
    tags.push("멍박 ×2");
  }
  if (loserPlayer.goCount >= 1) {
    mult *= 2;
    tags.push("고박 ×2");
  }

  return {
    baseScore: w.score,
    goPoints: points,
    mult,
    total: points * mult,
    tags
  };
}

function stealPi(state, fromTurn, toTurn, count = 1) {
  const from = state.players[fromTurn];
  const to = state.players[toTurn];
  let stolen = 0;
  for (let i = 0; i < count; i++) {
    // 1점 피 우선 빼앗기, 없으면 쌍피
    let idx = from.captured.findIndex(c => c.type === "pi" && c.pi === 1);
    if (idx < 0) idx = from.captured.findIndex(c => c.type === "pi" && c.pi === 2);
    if (idx < 0) break;
    const [card] = from.captured.splice(idx, 1);
    to.captured.push(card);
    stolen++;
  }
  return stolen;
}

function removeFromField(state, cardIds) {
  const set = new Set(cardIds);
  state.field = state.field.filter(c => !set.has(c.id));
}

function addCaptured(state, turn, cards) {
  state.players[turn].captured.push(...cards);
}

function finishTurn(state, notes) {
  const turn = state.turn;
  const opp = other(turn);
  const me = state.players[turn];

  // 판쓸이 체크 (덱에 카드가 남아있을 때)
  if (state.field.length === 0 && state.deck.length > 0 && state.lastPlayed) {
    const stolen = stealPi(state, opp, turn, 1);
    notes.push(stolen ? "판쓸이! (피 1장 획득)" : "판쓸이!");
  }

  state.pending = null;
  const scoreInfo = calcBaseScore(me);

  if (scoreInfo.score >= 7 && scoreInfo.score > me.lastGoScore) {
    if (state.deck.length === 0 || (me.hand.length === 0 && state.players[opp].hand.length === 0)) {
      const fin = calcFinalScore(me, state.players[opp]);
      state.phase = "finished";
      state.winner = turn;
      state.resultText = `${turn}P 승리! 최종 ${fin.total}점 (${fin.tags.join(", ")})`;
      state.lastEvent = notes.join(" · ") || state.resultText;
      return state;
    }
    state.phase = "go_stop";
    state.lastEvent = (notes.length ? notes.join(" · ") + " · " : "") +
      `${turn}P ${scoreInfo.score}점 달성! 고/스톱을 선택하세요.`;
    return state;
  }

  // 양쪽 모두 손패가 없거나 덱이 비면 종료(나가리)
  if (state.deck.length === 0 || (me.hand.length === 0 && state.players[opp].hand.length === 0)) {
    state.phase = "finished";
    state.winner = 0;
    state.resultText = "나가리(무승부)! 다음 판을 시작하세요.";
    state.lastEvent = notes.length ? notes.join(" · ") + " · 나가리" : "나가리(무승부)";
    return state;
  }

  state.turn = opp;
  state.phase = "playing";
  state.lastEvent = (notes.length ? notes.join(" · ") + " → " : "") + `${opp}P 차례입니다.`;
  return state;
}

function resolveDeckFlip(state, notes) {
  const turn = state.turn;
  const opp = other(turn);
  const p = state.pending || { handCard: null, handMatched: 0, handHadTwo: false, pendingCapture: [] };

  if (state.deck.length === 0) {
    if (p.pendingCapture.length) addCaptured(state, turn, p.pendingCapture);
    return finishTurn(state, notes);
  }

  const deckCard = state.deck.shift();
  state.lastFlipped = deckCard;
  const matches = state.field.filter(c => c.month === deckCard.month);

  // 쪽: 손패가 바닥 0장 매칭이었고, 뒤집은 패가 방금 낸 손패와 같은 월인 경우
  if (p.handCard && p.handMatched === 0 && deckCard.month === p.handCard.month) {
    removeFromField(state, [p.handCard.id]);
    addCaptured(state, turn, [p.handCard, deckCard]);
    const s = stealPi(state, opp, turn, 1);
    notes.push(s ? `쪽! ${deckCard.month}월 (+피 1장)` : `쪽! ${deckCard.month}월`);
    return finishTurn(state, notes);
  }

  // 뻑(설사): 손패가 바닥 1장 매칭했는데 뒤집은 패도 같은 월이 나와 3장이 바닥에 남은 경우
  if (p.handCard && p.handMatched === 1 && deckCard.month === p.handCard.month && matches.length === 0) {
    state.field.push(...p.pendingCapture, deckCard);
    notes.push(`뻑! (${deckCard.month}월 3장 바닥에 남음)`);
    return finishTurn(state, notes);
  }

  // 따닥: 손패가 바닥 2장 중 1장 가져오려 할 때 뒤집은 패가 나머지 1장과 같은 월
  if (p.handCard && p.handMatched === 1 && p.handHadTwo && deckCard.month === p.handCard.month && matches.length === 1) {
    removeFromField(state, [matches[0].id]);
    addCaptured(state, turn, [...p.pendingCapture, deckCard, matches[0]]);
    const s = stealPi(state, opp, turn, 1);
    notes.push(s ? `따닥! ${deckCard.month}월 (+피 1장)` : `따닥! ${deckCard.month}월`);
    return finishTurn(state, notes);
  }

  if (matches.length === 0) {
    state.field.push(deckCard);
    if (p.pendingCapture.length) addCaptured(state, turn, p.pendingCapture);
    return finishTurn(state, notes);
  }
  if (matches.length === 1) {
    removeFromField(state, [matches[0].id]);
    addCaptured(state, turn, [...p.pendingCapture, deckCard, matches[0]]);
    notes.push(`${deckCard.month}월 획득`);
    return finishTurn(state, notes);
  }
  if (matches.length === 3) {
    removeFromField(state, matches.map(m => m.id));
    addCaptured(state, turn, [...p.pendingCapture, deckCard, ...matches]);
    const s = stealPi(state, opp, turn, 1);
    notes.push(s ? `뻑 먹기! ${deckCard.month}월 (+피 1장)` : `뻑 먹기! ${deckCard.month}월`);
    return finishTurn(state, notes);
  }

  // matches.length === 2: 바닥에서 하나 선택
  state.pending = { ...p, deckCard, matches, notes };
  state.phase = "pick_field_deck";
  state.lastEvent = `${turn}P: 뒤집은 ${deckCard.month}월 패와 맞출 바닥 패를 선택하세요.`;
  return state;
}

export function playHandCard(prevState, cardId) {
  const state = structuredClone(prevState);
  if (state.phase !== "playing") return { ok: false, error: "지금은 패를 낼 수 없습니다." };
  const turn = state.turn;
  const opp = other(turn);
  const me = state.players[turn];
  const idx = me.hand.findIndex(c => c.id === cardId);
  if (idx < 0) return { ok: false, error: "손에 없는 패입니다." };

  const card = me.hand[idx];
  const notes = [];

  // 폭탄 이후 패스용 더미 패
  if (card.isBombDummy) {
    me.hand.splice(idx, 1);
    notes.push(`${turn}P 폭탄 패스`);
    state.pending = { handCard: null, handMatched: 0, handHadTwo: false, pendingCapture: [] };
    return { ok: true, state: resolveDeckFlip(state, notes) };
  }

  const sameInHand = me.hand.filter(c => !c.isBombDummy && c.month === card.month);
  const matches = state.field.filter(c => c.month === card.month);

  // 폭탄: 손패 3장 같은 월 + 바닥 1장
  if (sameInHand.length === 3 && matches.length === 1) {
    const ids = new Set(sameInHand.map(c => c.id));
    me.hand = me.hand.filter(c => !ids.has(c.id));
    removeFromField(state, [matches[0].id]);
    addCaptured(state, turn, [...sameInHand, matches[0]]);
    // 2턴 패스용 더미 패 추가
    me.hand.push(
      { id: -1000 - Date.now() % 10000 - 1, month: 0, type: "dummy", name: "폭탄 패스", isBombDummy: true },
      { id: -1000 - Date.now() % 10000 - 2, month: 0, type: "dummy", name: "폭탄 패스", isBombDummy: true }
    );
    if (!me.shakenMonths.includes(card.month)) {
      me.shakenMonths.push(card.month);
      me.shakeMult *= 2;
    }
    const s = stealPi(state, opp, turn, 1);
    state.lastPlayed = card;
    notes.push(s ? `폭탄! ${card.month}월 (+피 1장, ×2)` : `폭탄! ${card.month}월 (×2)`);
    state.pending = { handCard: null, handMatched: 0, handHadTwo: false, pendingCapture: [] };
    return { ok: true, state: resolveDeckFlip(state, notes) };
  }

  // 흔들기: 손패 3장 같은 월 + 바닥 0장
  if (sameInHand.length === 3 && matches.length === 0 && !me.shakenMonths.includes(card.month)) {
    me.shakenMonths.push(card.month);
    me.shakeMult *= 2;
    notes.push(`흔들기! ${card.month}월 (×2)`);
  }

  me.hand.splice(idx, 1);
  state.lastPlayed = card;

  if (matches.length === 0) {
    state.field.push(card);
    state.pending = { handCard: card, handMatched: 0, handHadTwo: false, pendingCapture: [] };
    return { ok: true, state: resolveDeckFlip(state, notes) };
  }
  if (matches.length === 1) {
    removeFromField(state, [matches[0].id]);
    state.pending = { handCard: card, handMatched: 1, handHadTwo: false, pendingCapture: [card, matches[0]] };
    return { ok: true, state: resolveDeckFlip(state, notes) };
  }
  if (matches.length === 3) {
    removeFromField(state, matches.map(m => m.id));
    const s = stealPi(state, opp, turn, 1);
    notes.push(s ? `뻑 먹기! ${card.month}월 (+피 1장)` : `뻑 먹기! ${card.month}월`);
    state.pending = { handCard: card, handMatched: 3, handHadTwo: false, pendingCapture: [card, ...matches] };
    return { ok: true, state: resolveDeckFlip(state, notes) };
  }

  // matches.length === 2: 선택 대기
  state.pending = { handCard: card, handMatched: 1, handHadTwo: true, pendingCapture: [], matches, notes };
  state.phase = "pick_field_hand";
  state.lastEvent = `${turn}P: ${card.month}월과 맞출 바닥 패를 선택하세요.`;
  return { ok: true, state };
}

export function pickFieldCard(prevState, fieldCardId) {
  const state = structuredClone(prevState);
  const p = state.pending;
  if (!p) return { ok: false, error: "선택할 바닥 패가 없습니다." };
  const target = p.matches.find(c => c.id === fieldCardId);
  if (!target) return { ok: false, error: "잘못된 선택입니다." };
  const turn = state.turn;
  const notes = [...(p.notes || [])];

  if (state.phase === "pick_field_hand") {
    removeFromField(state, [target.id]);
    state.pending = {
      handCard: p.handCard,
      handMatched: 1,
      handHadTwo: true,
      pendingCapture: [p.handCard, target]
    };
    return { ok: true, state: resolveDeckFlip(state, notes) };
  }

  if (state.phase === "pick_field_deck") {
    removeFromField(state, [target.id]);
    addCaptured(state, turn, [...(p.pendingCapture || []), p.deckCard, target]);
    notes.push(`${p.deckCard.month}월 선택 획득`);
    return { ok: true, state: finishTurn(state, notes) };
  }

  return { ok: false, error: "바닥 패 선택 단계가 아닙니다." };
}

export function chooseGoStop(prevState, decision) {
  const state = structuredClone(prevState);
  if (state.phase !== "go_stop") return { ok: false, error: "고/스톱 단계가 아닙니다." };
  const turn = state.turn;
  const opp = other(turn);
  const me = state.players[turn];
  const scoreInfo = calcBaseScore(me);

  if (decision === "go") {
    me.goCount += 1;
    me.lastGoScore = scoreInfo.score;
    state.turn = opp;
    state.phase = "playing";
    state.lastEvent = `${turn}P ${me.goCount}고 선언! (${scoreInfo.score}점) → ${opp}P 차례입니다.`;
    return { ok: true, state };
  }

  if (decision === "stop") {
    const fin = calcFinalScore(me, state.players[opp]);
    state.phase = "finished";
    state.winner = turn;
    state.resultText = `${turn}P 스톱 승리! 최종 ${fin.total}점 (${fin.tags.join(", ")})`;
    state.lastEvent = state.resultText;
    return { ok: true, state };
  }

  return { ok: false, error: "잘못된 선택입니다." };
}

export function toggleGukjin(prevState, playerNum) {
  const state = structuredClone(prevState);
  const p = state.players[playerNum];
  const hasGukjin = p.captured.some(c => c.isGukjin);
  if (!hasGukjin) return { ok: false, error: "국진 패를 보유하고 있지 않습니다." };
  p.gukjinAsPi = !p.gukjinAsPi;
  state.lastEvent = `${playerNum}P가 국진을 ${p.gukjinAsPi ? "쌍피(2피)" : "열끗"}로 전환했습니다.`;
  return { ok: true, state };
}
