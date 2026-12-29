import { openRoom } from "./room.js";
import { makeGame, draw, empty, W, H } from "./block-engine.js";

const $ = id => document.getElementById(id);
// 53장에서 두 값을 true로 변경한다.
const ATTACK = false;
const REMATCH = false;
const moves = [...document.querySelectorAll("[data-move]")];
let room, game, rival, startAt = 0, matchId = 0, seq = 0;
let lastSeq = 0, seenAttack = 0, tickAt = 0, sentAt = 0;
let sending = false, announced = false, failed = false, readyAllowed = false;
draw($("mine"), empty()); draw($("other"), empty());
function controls(on) { moves.forEach(b => b.disabled = !on); }
controls(false);
function isPlaying() {
    return game && !failed && Date.now() >= startAt &&
        Date.now() < startAt + 90000 && !game.snapshot().done;
}
function change(kind) { if (isPlaying()) game.move(kind); }
moves.forEach(b => b.onclick = () => change(b.dataset.move));
const keys = {
    ArrowLeft: "left", ArrowRight: "right",
    ArrowUp: "turn", ArrowDown: "down", " ": "drop"
};
document.addEventListener("keydown", e => {
    if (["INPUT", "BUTTON", "A"].includes(document.activeElement?.tagName)) return;
    const kind = keys[e.key]; if (kind && isPlaying()) {
        e.preventDefault(); change(kind);
    }
});
function enter(role) {
    if (room) return;
    const name = $("name").value.trim();
    const code = role === 1 ? crypto.randomUUID().replaceAll("-", "").slice(0, 8)
        : $("code").value.trim().toLowerCase();
    if (!name || name.length > 20 || !/^[a-f0-9]{8}$/.test(code)) {
        $("status").textContent = "별명과 코드를 확인하세요."; return;
    }
    $("code").value = code;
    ["create", "join", "name", "code"].forEach(id => $(id).disabled = true);
    $("leave").disabled = false;
    room = openRoom({
        role, code, name,
        onStatus(s, fatal) {
            $("status").textContent = s; readyAllowed = false;
            if (fatal) { failed = true; game?.stop(); controls(false); }
        },
        onInfo(info) {
            $("players").textContent = "1P " + info.host + " / 2P " + info.guest;
            readyAllowed = info.canReady;
            $("ready").textContent = matchId ? "재대결 준비" : "경기 준비";
            $("status").textContent = matchId ? "경기 방 연결됨" : "두 참가자 연결됨";
        },
        onStart(id, time) {
            matchId = id; startAt = time; game = makeGame(id);
            rival = null; seq = 0; lastSeq = 0; seenAttack = 0;
            tickAt = time; sentAt = 0; announced = false; readyAllowed = false;
            controls(false); draw($("other"), empty());
            $("theirScore").textContent = "점수 0";
        },
        onSnapshot(p) {
            if (!game || failed || !valid(p) || p.seq <= lastSeq) return;
            lastSeq = p.seq; rival = p;
            if (ATTACK) {
                const total = Math.floor(p.lines / 3);
                const delta = Math.max(0, total - seenAttack);
                seenAttack = Math.max(total, seenAttack);
                if (delta) game.addGarbage(Math.min(delta, 8));
            }
            draw($("other"), p.cells);
            $("theirScore").textContent = "점수 " + p.score + " / 줄 " + p.lines;
        }
    });
}
function valid(p) {
    return Number.isInteger(p.seq) && p.seq > 0 &&
        Number.isInteger(p.score) && p.score >= 0 && p.score <= 100000 &&
        Number.isInteger(p.lines) && p.lines >= 0 && p.lines <= 1000 &&
        p.score === p.lines * 100 && typeof p.done === "boolean" &&
        Array.isArray(p.cells) && p.cells.length === H &&
        p.cells.every(r => Array.isArray(r) && r.length === W &&
            r.every(v => Number.isInteger(v) && v >= 0 && v <= 5));
}
$("create").onclick = () => enter(1);
$("join").onclick = () => enter(2);
$("ready").onclick = () => {
    readyAllowed = false; $("ready").disabled = true; room?.ready();
};
$("leave").onclick = async () => {
    failed = true; controls(false);
    try { await room?.leave(); } finally { location.reload(); }
};
setInterval(() => {
    const local = game?.snapshot();
    $("ready").disabled = failed || !readyAllowed ||
        (matchId > 0 && (!REMATCH || !local?.done || !rival?.done));
    if (!game || failed) return;
    const now = Date.now();
    if (now < startAt) {
        $("result").textContent = "시작까지 " + Math.ceil((startAt - now) / 1000) + "초";
    } else {
        if (now >= startAt + 90000) game.stop();
        if (isPlaying() && now - tickAt >= 600) { game.move("down"); tickAt = now; }
        controls(isPlaying());
        const s = game.snapshot();
        draw($("mine"), s.cells);
        $("myScore").textContent = "점수 " + s.score + " / 줄 " + s.lines +
            " / 대기 방해 " + s.pending;
        if (s.done && rival?.done) {
            $("result").textContent = s.score === rival.score ? "무승부" :
                s.score > rival.score ? "나의 승리" : "상대 승리";
        } else if (s.done) $("result").textContent = "내 경기 종료, 상대 대기";
        else $("result").textContent = "남은 시간 " +
            Math.max(0, Math.ceil((startAt + 90000 - now) / 1000)) + "초";
        if (s.done && !announced) { announced = true; room.finish(); }
    }
    // 초당 최대 2회, 최종 상태도 재전송하여 누락을 줄인다.
    if (now - sentAt >= 500 && !sending) {
        sentAt = now; sending = true;
        room.send({ ...game.snapshot(), seq: ++seq })
            .catch(() => { }).finally(() => { sending = false; });
    }
}, 50);