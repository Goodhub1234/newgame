import {
  MONTH_EMOJI,
  createInitialGame,
  playHandCard,
  pickFieldCard,
  chooseGoStop,
  toggleGukjin,
  partitionCaptured,
  calcBaseScore
} from "./rules.js";

const $ = id => document.getElementById(id);
let state = createInitialGame();
let aiTimer = null;

function makeCardEl(card, { mini = false, clickable = false, target = false, onClick = null } = {}) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "hw-card" +
    (card.isBombDummy ? " is-dummy" : ` type-${card.type}`) +
    (mini ? " is-mini" : "") +
    (clickable ? " clickable" : "") +
    (target ? " is-target" : "");
  el.disabled = !clickable;

  if (card.isBombDummy) {
    el.textContent = "폭탄\n패스";
  } else {
    const m = document.createElement("span");
    m.className = "hw-month";
    m.textContent = card.month + "월";

    const em = document.createElement("span");
    em.className = "hw-emoji";
    em.textContent = MONTH_EMOJI[card.month] || "🎴";

    const tag = document.createElement("span");
    let tagClass = "t-pi", tagText = card.pi === 2 ? "쌍피" : "피";
    if (card.type === "kwang") { tagClass = "t-kwang"; tagText = card.isBi ? "비광" : "광"; }
    else if (card.type === "animal") { tagClass = "t-cho"; tagText = card.isGukjin ? "국진" : (card.isGodori ? "고도리" : "열끗"); }
    else if (card.type === "ribbon") {
      tagClass = card.tag === "hong" ? "t-hong" : card.tag === "cheong" ? "t-cheong" : card.tag === "cho" ? "t-cho" : "t-bi";
      tagText = card.tag === "hong" ? "홍단" : card.tag === "cheong" ? "청단" : card.tag === "cho" ? "초단" : "비띠";
    }
    tag.className = "hw-tag " + tagClass;
    tag.textContent = tagText;

    el.append(m, em, tag);
  }
  if (clickable && onClick) el.onclick = onClick;
  return el;
}

function renderCaptured(container, player) {
  const parts = partitionCaptured(player);
  const groups = [
    ["광", parts.kwang],
    ["열끗", parts.animal],
    ["띠", parts.ribbon],
    ["피", parts.pi]
  ];
  container.replaceChildren(...groups.map(([label, cards]) => {
    const box = document.createElement("div");
    box.className = "cap-group";
    const title = document.createElement("div");
    title.className = "cap-title";
    const countLabel = label === "피"
      ? cards.reduce((s, c) => s + (c.isGukjin ? 2 : c.pi || 1), 0)
      : cards.length;
    title.textContent = `${label} (${countLabel})`;
    const row = document.createElement("div");
    row.className = "cap-cards";
    for (const c of cards) row.append(makeCardEl(c, { mini: true }));
    box.append(title, row);
    return box;
  }));
}

function render() {
  const myP = state.players[1];
  const oppP = state.players[2];
  const myScore = calcBaseScore(myP);
  const oppScore = calcBaseScore(oppP);
  const isMyTurn = state.turn === 1;

  $("my-score").textContent = `${myScore.score}점` + (myP.goCount ? ` (${myP.goCount}고)` : "") + (myP.shakeMult > 1 ? ` ×${myP.shakeMult}` : "");
  $("opp-score").textContent = `${oppScore.score}점` + (oppP.goCount ? ` (${oppP.goCount}고)` : "") + (oppP.shakeMult > 1 ? ` ×${oppP.shakeMult}` : "");
  $("my-meta").textContent = `손패 ${myP.hand.length}장`;
  $("opp-meta").textContent = `손패 ${oppP.hand.length}장`;
  $("deck-info").textContent = `덱 ${state.deck.length}장`;
  $("event-banner").textContent = state.lastEvent.replaceAll("1P", "나").replaceAll("2P", "AI");
  $("last-flip").textContent = state.lastFlipped ? `방금 뒤집힘: ${state.lastFlipped.month}월 ${state.lastFlipped.name}` : "";

  const badge = $("turn-badge");
  if (state.phase === "finished") {
    badge.textContent = "종료";
    badge.className = "turn-badge";
    $("status").textContent = "게임 종료";
  } else if (isMyTurn) {
    badge.textContent = "내 차례!";
    badge.className = "turn-badge is-my-turn";
    $("status").textContent = "내 차례";
  } else {
    badge.textContent = "AI 생각 중...";
    badge.className = "turn-badge";
    $("status").textContent = "AI 차례";
  }

  const hasGukjin = myP.captured.some(c => c.isGukjin);
  $("toggle-gukjin").hidden = !hasGukjin;
  $("toggle-gukjin").textContent = myP.gukjinAsPi ? "국진→열끗 전환" : "국진→쌍피 전환";

  $("opp-hand").replaceChildren(...oppP.hand.map(() => {
    const b = document.createElement("div");
    b.className = "hw-card is-back";
    return b;
  }));

  renderCaptured($("opp-captured"), oppP);
  renderCaptured($("my-captured"), myP);

  const pickIds = new Set(
    (isMyTurn && (state.phase === "pick_field_hand" || state.phase === "pick_field_deck"))
      ? (state.pending?.matches || []).map(c => c.id)
      : []
  );
  $("field").replaceChildren(...state.field.map(c =>
    makeCardEl(c, {
      clickable: pickIds.has(c.id),
      target: pickIds.has(c.id),
      onClick: () => runAction(() => pickFieldCard(state, c.id))
    })
  ));

  const canPlay = isMyTurn && state.phase === "playing";
  $("my-hand").replaceChildren(...myP.hand.map(c =>
    makeCardEl(c, {
      clickable: canPlay,
      onClick: () => runAction(() => playHandCard(state, c.id))
    })
  ));

  const showGoStop = isMyTurn && state.phase === "go_stop";
  $("gostop-modal").hidden = !showGoStop;
  if (showGoStop) {
    $("gostop-title").textContent = `${myScore.score}점 달성! (${myScore.details.join(", ")})`;
  }

  const finished = state.phase === "finished";
  $("result-box").hidden = !finished;
  $("result-text").textContent = state.resultText.replaceAll("1P", "나").replaceAll("2P", "AI");
}

function cardValue(c) {
  if (c.type === "kwang") return 4;
  if (c.type === "animal") return 3;
  if (c.type === "ribbon") return 2;
  return c.pi || 1;
}

function scheduleAi() {
  clearTimeout(aiTimer);
  if (state.phase === "finished" || state.turn !== 2) return;
  aiTimer = setTimeout(() => {
    if (state.phase === "playing") {
      const hand = state.players[2].hand;
      // 바닥과 맞는 패 중 가치가 높은 것 우선 선택
      let best = hand[0], bestScore = -1;
      for (const c of hand) {
        if (c.isBombDummy) { best = c; break; }
        const matches = state.field.filter(f => f.month === c.month);
        const s = matches.length > 0
          ? cardValue(c) + Math.max(...matches.map(cardValue)) + (matches.length === 3 ? 10 : 0)
          : -cardValue(c);
        if (s > bestScore) { bestScore = s; best = c; }
      }
      runAction(() => playHandCard(state, best.id));
    } else if (state.phase === "pick_field_hand" || state.phase === "pick_field_deck") {
      const matches = state.pending?.matches || [];
      const best = [...matches].sort((a, b) => cardValue(b) - cardValue(a))[0];
      if (best) runAction(() => pickFieldCard(state, best.id));
    } else if (state.phase === "go_stop") {
      // AI는 덱이 6장 이상 남아있고 고를 한 적이 없으면 1번 고 도전, 아니면 스톱
      const aiP = state.players[2];
      const decision = (aiP.goCount === 0 && state.deck.length >= 6) ? "go" : "stop";
      runAction(() => chooseGoStop(state, decision));
    }
  }, 650);
}

function runAction(fn) {
  const res = fn();
  if (!res?.ok) return;
  state = res.state;
  render();
  scheduleAi();
}

$("btn-go").onclick = () => runAction(() => chooseGoStop(state, "go"));
$("btn-stop").onclick = () => runAction(() => chooseGoStop(state, "stop"));
$("toggle-gukjin").onclick = () => runAction(() => toggleGukjin(state, 1));
$("restart").onclick = () => {
  clearTimeout(aiTimer);
  state = createInitialGame();
  render();
};

render();
