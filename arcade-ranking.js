import { supabase } from "./lib/supabase.js";
import { topScores } from "./lib/scores.js";

const GAMES = ["rps", "tetris", "blackjack", "megaslash"];
const AUTO_REFRESH_MS = 20000;

const liveBadge = document.getElementById("live-badge");
const liveStatusText = document.getElementById("live-status-text");
const liveUpdatedAt = document.getElementById("live-updated-at");
const refreshAllBtn = document.getElementById("refresh-all-rankings");

const requestCounters = Object.fromEntries(GAMES.map((g) => [g, 0]));
let isManualRefreshing = false;

function formatTimeNow() {
  return new Date().toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function setCardStatus(game, type, message) {
  const statusEl = document.querySelector(`[data-rank-status="${game}"]`);
  const listEl = document.querySelector(`[data-rank-list="${game}"]`);
  if (!statusEl || !listEl) return;

  statusEl.className = type ? `mini-status is-${type}` : "mini-status";
  statusEl.textContent = message;
  statusEl.hidden = !message;
  if (message) {
    listEl.hidden = true;
  }
}

function renderCardRows(game, rows) {
  const statusEl = document.querySelector(`[data-rank-status="${game}"]`);
  const listEl = document.querySelector(`[data-rank-list="${game}"]`);
  if (!statusEl || !listEl) return;

  listEl.replaceChildren();

  rows.forEach((row, idx) => {
    const rank = idx + 1;
    const li = document.createElement("li");
    li.className = rank <= 3 ? `mini-rank-item rank-${rank}` : "mini-rank-item";

    const badge = document.createElement("span");
    badge.className = "mini-rank-badge";
    badge.textContent = String(rank);
    badge.setAttribute("aria-label", `${rank}위`);

    const name = document.createElement("span");
    name.className = "mini-rank-name";
    name.textContent = row.nickname;

    const score = document.createElement("span");
    score.className = "mini-rank-score";
    const num = Number(row.score);
    score.textContent = Number.isFinite(num) ? `${num.toLocaleString()}점` : `${row.score}점`;

    li.append(badge, name, score);
    listEl.append(li);
  });

  statusEl.hidden = true;
  listEl.hidden = false;
}

async function loadGameRanking(game, { silent = false } = {}) {
  const reqId = ++requestCounters[game];
  const listEl = document.querySelector(`[data-rank-list="${game}"]`);
  const hasExistingRows = listEl && !listEl.hidden && listEl.children.length > 0;

  if (!silent || !hasExistingRows) {
    setCardStatus(game, "loading", "불러오는 중...");
  }

  try {
    const rows = await topScores(game);
    if (reqId !== requestCounters[game]) return;

    const safeRows = Array.isArray(rows) ? rows : [];
    if (safeRows.length === 0) {
      setCardStatus(game, "empty", "아직 등록된 기록이 없습니다.");
    } else {
      renderCardRows(game, safeRows);
    }
    liveUpdatedAt.textContent = `최근 갱신 ${formatTimeNow()}`;
  } catch (err) {
    if (reqId !== requestCounters[game]) return;
    const reason = err?.message || "조회 오류";
    setCardStatus(game, "error", `조회 실패: ${reason}`);
  }
}

async function loadAllRankings({ silent = false } = {}) {
  await Promise.allSettled(GAMES.map((game) => loadGameRanking(game, { silent })));
}

function updateLiveBadge(state) {
  if (!liveBadge || !liveStatusText) return;
  liveBadge.classList.remove("is-live", "is-error");

  if (state === "SUBSCRIBED") {
    liveBadge.classList.add("is-live");
    liveStatusText.textContent = "실시간 랭킹 연결됨";
  } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
    liveBadge.classList.add("is-live");
    liveStatusText.textContent = "자동 갱신 모드 (20초)";
  } else {
    liveStatusText.textContent = "실시간 연결 중...";
  }
}

refreshAllBtn.addEventListener("click", async () => {
  if (isManualRefreshing) return;
  isManualRefreshing = true;
  refreshAllBtn.disabled = true;
  refreshAllBtn.textContent = "새로고침 중...";
  try {
    await loadAllRankings({ silent: false });
  } finally {
    isManualRefreshing = false;
    refreshAllBtn.disabled = false;
    refreshAllBtn.textContent = "랭킹 새로고침";
  }
});

// 초기 로드
loadAllRankings({ silent: false });

// 1) Supabase Realtime 구독 (scores 테이블 변경 시 즉시 반영)
let realtimeChannel = null;
try {
  realtimeChannel = supabase
    .channel("arcade-scores-live")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "scores" },
      (payload) => {
        const changedGame = payload.new?.game || payload.old?.game;
        if (changedGame && GAMES.includes(changedGame)) {
          loadGameRanking(changedGame, { silent: true });
        } else {
          loadAllRankings({ silent: true });
        }
      }
    )
    .subscribe((status) => {
      updateLiveBadge(status);
    });
} catch {
  updateLiveBadge("CHANNEL_ERROR");
}

// 2) 탭 복귀 및 주기적 자동 갱신 (Realtime 미활성 환경에서도 최신 유지)
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    loadAllRankings({ silent: true });
  }
});

window.addEventListener("focus", () => {
  loadAllRankings({ silent: true });
});

window.setInterval(() => {
  if (document.visibilityState === "visible") {
    loadAllRankings({ silent: true });
  }
}, AUTO_REFRESH_MS);

window.addEventListener("beforeunload", () => {
  if (realtimeChannel) {
    supabase.removeChannel(realtimeChannel);
  }
});
