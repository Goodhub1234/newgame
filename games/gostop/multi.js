import { supabase } from "../../lib/supabase.js";
import { reserve, directory } from "../../lib/rooms.js";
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

let channel = null, seat = null, room = "", me = null;
let hostId = "", peerId = "";
let active = false, registered = false, busy = false, closed = false;
let gameState = null;
let outSeq = 0, remoteSeq = 0;
let sendingChat = false, lastSent = 0;
const seenActions = new Set();
let queue = Promise.resolve();
let snapshotTimer = null;

const listing = directory("gostop", code => start(2, code), () => busy || !!seat || closed);

function say(text) { $("status").textContent = text; }
function safeName(v) { return typeof v === "string" ? v.slice(0, 20) : "익명"; }

function chatLine(text) {
  const li = document.createElement("li");
  li.textContent = text;
  $("messages").append(li);
  while ($("messages").children.length > 100) $("messages").firstElementChild.remove();
  $("messages").scrollTop = $("messages").scrollHeight;
}

function enqueue(fn) {
  queue = queue.then(async () => {
    if (active) await fn();
  }).catch(() => stop("연결 또는 상태 오류"));
}

function stop(message) {
  active = false;
  closed = true;
  clearInterval(snapshotTimer);
  say(message + " — 퇴장 후 다시 입장하세요.");
  $("message").disabled = true;
  $("send").disabled = true;
  const c = channel, s = seat;
  channel = null; seat = null;
  void (async () => {
    try { if (c) await supabase.removeChannel(c); }
    finally { await s?.leave(); }
  })().catch(() => {});
}

async function publishPresence() {
  if (!active || !channel) throw Error("disconnected");
  const { id, role, name, opponent } = me;
  const res = await channel.track({ id, role, name, opponent: opponent || "" });
  if (res !== "ok") throw Error("track failed");
}

async function broadcastState() {
  if (!active || !registered || !me || me.role !== 1 || !gameState) return;
  try {
    await channel.send({
      type: "broadcast",
      event: "game-state",
      payload: { sender: me.id, seq: ++outSeq, state: gameState }
    });
  } catch { /* 다음 주기 전송으로 복구 */ }
}

function sendGuestAction(action) {
  if (!active || !registered || !channel || me.role !== 2 || !peerId) return;
  const payload = {
    sender: me.id,
    actionId: crypto.randomUUID(),
    ...action
  };
  void channel.send({
    type: "broadcast",
    event: "player-action",
    payload
  }).catch(() => say("전송 실패 — 다시 시도하세요."));
}

function applyAction(actorRole, action) {
  if (!gameState || me.role !== 1) return;
  let result = null;
  if (action.type === "rematch" && gameState.phase === "finished") {
    gameState = createInitialGame();
    render();
    void broadcastState();
    chatLine("🎴 새 판이 시작되었습니다!");
    return;
  }
  if (action.type === "toggle_gukjin") {
    result = toggleGukjin(gameState, actorRole);
  } else {
    if (gameState.turn !== actorRole) return;
    if (action.type === "play") result = playHandCard(gameState, action.cardId);
    else if (action.type === "pick_field") result = pickFieldCard(gameState, action.cardId);
    else if (action.type === "go_stop") result = chooseGoStop(gameState, action.decision);
  }
  if (result?.ok) {
    gameState = result.state;
    render();
    void broadcastState();
  } else if (result?.error && actorRole === me.role) {
    say(result.error);
  }
}

function dispatchAction(action) {
  if (!active || !me || !gameState) return;
  if (me.role === 1) applyAction(1, action);
  else sendGuestAction(action);
}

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
  if (!gameState || !me) return;
  const myRole = me.role;
  const oppRole = myRole === 1 ? 2 : 1;
  const myP = gameState.players[myRole];
  const oppP = gameState.players[oppRole];
  const myScore = calcBaseScore(myP);
  const oppScore = calcBaseScore(oppP);
  const isMyTurn = gameState.turn === myRole;

  $("my-score").textContent = `${myScore.score}점` + (myP.goCount ? ` (${myP.goCount}고)` : "") + (myP.shakeMult > 1 ? ` ×${myP.shakeMult}` : "");
  $("opp-score").textContent = `${oppScore.score}점` + (oppP.goCount ? ` (${oppP.goCount}고)` : "") + (oppP.shakeMult > 1 ? ` ×${oppP.shakeMult}` : "");
  $("my-meta").textContent = `손패 ${myP.hand.length}장`;
  $("opp-meta").textContent = `손패 ${oppP.hand.length}장`;
  $("deck-info").textContent = `덱 ${gameState.deck.length}장`;
  $("event-banner").textContent = gameState.lastEvent;
  $("last-flip").textContent = gameState.lastFlipped ? `방금 뒤집힘: ${gameState.lastFlipped.month}월 ${gameState.lastFlipped.name}` : "";

  const badge = $("turn-badge");
  if (gameState.phase === "finished") {
    badge.textContent = "종료";
    badge.className = "turn-badge";
  } else if (isMyTurn) {
    badge.textContent = "내 차례!";
    badge.className = "turn-badge is-my-turn";
  } else {
    badge.textContent = "상대 차례";
    badge.className = "turn-badge";
  }

  // 국진 쌍피 전환 버튼
  const hasGukjin = myP.captured.some(c => c.isGukjin);
  $("toggle-gukjin").hidden = !hasGukjin;
  $("toggle-gukjin").textContent = myP.gukjinAsPi ? "국진→열끗 전환" : "국진→쌍피 전환";

  // 상대 뒷면 패
  $("opp-hand").replaceChildren(...oppP.hand.map(() => {
    const b = document.createElement("div");
    b.className = "hw-card is-back";
    return b;
  }));

  // 획득 패
  renderCaptured($("opp-captured"), oppP);
  renderCaptured($("my-captured"), myP);

  // 바닥 패
  const pickIds = new Set(
    (isMyTurn && (gameState.phase === "pick_field_hand" || gameState.phase === "pick_field_deck"))
      ? (gameState.pending?.matches || []).map(c => c.id)
      : []
  );
  $("field").replaceChildren(...gameState.field.map(c =>
    makeCardEl(c, {
      clickable: pickIds.has(c.id),
      target: pickIds.has(c.id),
      onClick: () => dispatchAction({ type: "pick_field", cardId: c.id })
    })
  ));

  // 내 손패
  const canPlayHand = isMyTurn && gameState.phase === "playing";
  $("my-hand").replaceChildren(...myP.hand.map(c =>
    makeCardEl(c, {
      clickable: canPlayHand,
      onClick: () => dispatchAction({ type: "play", cardId: c.id })
    })
  ));

  // 고/스톱 모달
  const showGoStop = isMyTurn && gameState.phase === "go_stop";
  $("gostop-modal").hidden = !showGoStop;
  if (showGoStop) {
    $("gostop-title").textContent = `${myScore.score}점 달성! (${myScore.details.join(", ")})`;
  }

  // 결과 박스 & 새 판 버튼
  const finished = gameState.phase === "finished";
  $("result-box").hidden = !finished;
  $("result-text").textContent = gameState.resultText;
  $("rematch").hidden = !finished;
}

async function reconcile() {
  if (!registered || !active || !channel) return;
  const all = Object.values(channel.presenceState()).flat()
    .filter(p => p && typeof p.id === "string" && (p.role === 1 || p.role === 2));

  $("member-count").textContent = `접속자 ${Math.min(all.length, 2)}/2명`;
  $("members").replaceChildren(...all.map(m => {
    const li = document.createElement("li");
    li.textContent = `${m.role}P · ${safeName(m.name)}`;
    return li;
  }));

  if (me.role === 1 && !me.opponent) {
    const candidate = all.filter(p => p.role === 2)
      .sort((a, b) => a.id.localeCompare(b.id))[0];
    if (candidate) {
      me.opponent = candidate.id;
      await publishPresence();
    }
  }

  const host = me.role === 1 ? me : all.find(p => p.role === 1 && p.opponent === me.id);
  if (!host) {
    if (hostId) { stop("방장 연결이 끊겼습니다"); return; }
    say(all.some(p => p.role === 1 && p.opponent)
      ? "이미 다른 2P가 입장했습니다."
      : "1P의 입장 승인을 기다립니다.");
    return;
  }
  if (hostId && hostId !== host.id) { stop("방장이 변경되었습니다"); return; }
  hostId = host.id;

  const guest = me.role === 2 ? me : all.find(p => p.role === 2 && p.id === host.opponent);
  $("my-name").textContent = `${me.role}P · ${me.name}`;
  $("opp-name").textContent = guest
    ? `${me.role === 1 ? 2 : 1}P · ${safeName(me.role === 1 ? guest.name : host.name)}`
    : "상대 대기 중";

  if (!guest) {
    if (peerId) { stop("상대 연결이 끊겼습니다"); return; }
    say("2P를 기다립니다...");
    return;
  }
  const other = me.role === 1 ? guest : host;
  if (peerId && peerId !== other.id) { stop("상대가 변경되었습니다"); return; }
  peerId = other.id;

  // 양쪽 입장 완료 → 방장이 게임 시작
  if (me.role === 1 && !gameState) {
    gameState = createInitialGame();
    say("게임 진행 중");
    render();
    await broadcastState();
  } else if (me.role === 2 && gameState) {
    say("게임 진행 중");
    render();
  } else {
    say("패를 돌리는 중...");
  }
}

async function start(role, code = $("room").value.trim().toLowerCase()) {
  if (channel || busy || seat || closed) return;
  if (!window.isSecureContext) { say("localhost 또는 HTTPS에서 실행하세요."); return; }
  const nickname = $("name").value.trim();
  const title = $("room-title").value.trim();
  if (!nickname || nickname.length > 20) { say("별명을 1~20자로 입력하세요."); return; }
  if (role === 1 ? (!title || title.length > 30) : !/^[0-9a-f]{8}$/.test(code)) {
    say(role === 1 ? "방 이름을 1~30자로 입력하세요." : "8자리 방 코드를 입력하세요.");
    return;
  }

  busy = true;
  const fields = ["create", "join", "name", "room", "room-title"];
  fields.forEach(id => $(id).disabled = true);
  try {
    seat = await reserve("gostop", { create: role === 1, code, title, capacity: 2 });
    room = seat.code;
    seat.keepAlive(() => stop("방 종료 또는 예약 만료"));
  } catch (e) {
    say(e.message);
    fields.forEach(id => $(id).disabled = false);
    busy = false;
    listing.refresh();
    return;
  }

  busy = false;
  me = { id: crypto.randomUUID(), role, name: nickname, opponent: "" };
  $("code").textContent = "방 코드: " + room;
  $("room").value = room;
  $("leave").disabled = false;
  active = true;
  say("실시간 연결 중...");

  const c = supabase.channel("gostop:" + room, {
    config: { presence: { key: me.id }, broadcast: { self: false, ack: false } }
  });
  channel = c;

  c.on("presence", { event: "sync" }, () => {
    enqueue(reconcile);
  }).on("broadcast", { event: "game-state" }, ({ payload: p }) => {
    if (!active || me.role !== 2 || !hostId || p?.sender !== hostId) return;
    if (!Number.isInteger(p.seq) || p.seq <= remoteSeq || !p.state) return;
    remoteSeq = p.seq;
    gameState = p.state;
    say("게임 진행 중");
    render();
  }).on("broadcast", { event: "player-action" }, ({ payload: p }) => {
    if (!active || me.role !== 1 || !peerId || p?.sender !== peerId) return;
    if (typeof p.actionId !== "string" || seenActions.has(p.actionId)) return;
    seenActions.add(p.actionId);
    if (seenActions.size > 200) seenActions.delete(seenActions.values().next().value);
    enqueue(() => applyAction(2, p));
  }).on("broadcast", { event: "chat" }, ({ payload: p }) => {
    if (!active || typeof p?.text !== "string") return;
    chatLine(`${safeName(p.nickname)}: ${p.text.slice(0, 200)}`);
  }).subscribe(status => {
    if (!active || channel !== c) return;
    if (status === "SUBSCRIBED" && !registered) {
      enqueue(async () => {
        if (registered) return;
        await publishPresence();
        registered = true;
        $("message").disabled = false;
        $("send").disabled = false;
        // 게스트 초기 동기화 보강용 (방장만 3초 주기 재전송)
        if (me.role === 1) snapshotTimer = setInterval(() => void broadcastState(), 3000);
        await reconcile();
      });
    } else if (status !== "SUBSCRIBED") {
      stop("연결 상태: " + status);
    }
  });
}

async function sendChat(text) {
  if (!active || !registered || !channel || sendingChat) return;
  if (Date.now() - lastSent < 3000) { say("채팅은 3초 후 다시 전송하세요."); return; }
  sendingChat = true; lastSent = Date.now();
  $("send").disabled = true;
  try {
    await channel.send({
      type: "broadcast",
      event: "chat",
      payload: { nickname: me.name, text }
    });
    chatLine(`${me.name}: ${text}`);
    $("message").value = "";
  } catch {
    say("채팅 전송 오류");
  } finally {
    sendingChat = false;
    if (active && registered) $("send").disabled = false;
  }
}

$("create").onclick = () => start(1);
$("join").onclick = () => start(2);
$("btn-go").onclick = () => dispatchAction({ type: "go_stop", decision: "go" });
$("btn-stop").onclick = () => dispatchAction({ type: "go_stop", decision: "stop" });
$("toggle-gukjin").onclick = () => dispatchAction({ type: "toggle_gukjin" });
$("rematch").onclick = () => dispatchAction({ type: "rematch" });
$("chat-form").onsubmit = e => {
  e.preventDefault();
  const text = $("message").value.trim();
  if (text && text.length <= 200) void sendChat(text);
};
$("leave").onclick = async () => {
  active = false;
  clearInterval(snapshotTimer);
  listing.stop();
  $("leave").disabled = true;
  try { if (channel) await supabase.removeChannel(channel); }
  finally { await seat?.leave(); location.reload(); }
};
