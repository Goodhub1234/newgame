import { topScores } from "./lib/scores.js";

const game = document.querySelector("#game");
const list = document.querySelector("#list");
const status = document.querySelector("#status");
const refresh = document.querySelector("#refresh");
const rankingCard = document.querySelector("#ranking-card");
const rankingTitle = document.querySelector("#ranking-title");

const GAME_LABELS = {
  rps: "가위바위보",
  tetris: "테트리스",
  blackjack: "블랙잭",
  megaslash: "메가 슬래시",
};

let request = 0;

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function setStatus(type, message) {
  status.className = type ? `status-box is-${type}` : "status-box";
  status.textContent = message;
  status.hidden = !message;
}

function renderRows(rows) {
  list.replaceChildren();
  rows.forEach((row, index) => {
    const rank = index + 1;
    const li = document.createElement("li");
    li.className = rank <= 3 ? `ranking-item rank-${rank}` : "ranking-item";

    const badge = document.createElement("span");
    badge.className = "rank-badge";
    badge.textContent = String(rank);
    badge.setAttribute("aria-label", `${rank}위`);

    const player = document.createElement("div");
    player.className = "rank-player";

    const nickname = document.createElement("span");
    nickname.className = "rank-nickname";
    nickname.textContent = row.nickname;
    player.append(nickname);

    const formattedDate = formatDate(row.created_at);
    if (formattedDate) {
      const dateEl = document.createElement("span");
      dateEl.className = "rank-date";
      dateEl.textContent = formattedDate;
      player.append(dateEl);
    }

    const score = document.createElement("span");
    score.className = "rank-score";
    const numericScore = Number(row.score);
    score.textContent = Number.isFinite(numericScore)
      ? `${numericScore.toLocaleString()}점`
      : `${row.score}점`;

    li.append(badge, player, score);
    list.append(li);
  });
}

async function load() {
  const id = ++request;
  const selectedGame = game.value;
  rankingTitle.textContent = `${GAME_LABELS[selectedGame] || selectedGame} TOP 5`;

  list.replaceChildren();
  list.hidden = true;
  rankingCard.setAttribute("aria-busy", "true");
  refresh.disabled = true;
  refresh.textContent = "불러오는 중...";
  setStatus("loading", "랭킹을 불러오는 중입니다...");

  try {
    const rows = await topScores(selectedGame);
    if (id !== request) return;

    const safeRows = Array.isArray(rows) ? rows : [];
    if (safeRows.length === 0) {
      list.hidden = true;
      setStatus("empty", "아직 등록된 기록이 없습니다. 게임을 플레이해 첫 기록을 남겨보세요!");
      return;
    }

    renderRows(safeRows);
    list.hidden = false;
    setStatus("", "");
  } catch (e) {
    if (id !== request) return;
    list.hidden = true;
    const reason = e?.message || "네트워크 상태를 확인하고 다시 시도해 주세요.";
    setStatus("error", `조회 실패: ${reason}`);
  } finally {
    if (id === request) {
      rankingCard.setAttribute("aria-busy", "false");
      refresh.disabled = false;
      refresh.textContent = "새로고침";
    }
  }
}

const initialGame = new URLSearchParams(window.location.search).get("game");
if (initialGame && Object.prototype.hasOwnProperty.call(GAME_LABELS, initialGame)) {
  game.value = initialGame;
}

game.addEventListener("change", load);
refresh.addEventListener("click", load);
load();
