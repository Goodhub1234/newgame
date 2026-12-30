import { login, currentUser } from "../lib/auth.js";

const $ = id => document.getElementById(id);

function setStatus(message, type = "") {
    const el = $("status");
    el.textContent = message;
    el.className = type ? `is-${type}` : "";
}

async function checkExistingSession() {
    try {
        const user = await currentUser();
        if (user) {
            setStatus("이미 로그인되어 있습니다. 홈으로 이동합니다...", "ok");
            location.replace("../index.html");
        }
    } catch {
        // 세션 확인 실패 시 로그인 폼을 그대로 유지
    }
}

$("login").onsubmit = async e => {
    e.preventDefault();
    const button = e.target.querySelector("button");
    button.disabled = true;
    setStatus("로그인 중...");
    try {
        await login($("id").value, $("password").value);
        $("password").value = "";
        setStatus("로그인 성공! 이동 중...", "ok");
        location.replace("../index.html");
    } catch (err) {
        $("password").value = "";
        const msg = err?.message || "ID 또는 비밀번호를 확인하세요.";
        const safeMsg =
            msg.includes("요청이 너무 많습니다") || msg.includes("네트워크")
                ? msg
                : "ID 또는 비밀번호를 확인하세요.";
        setStatus(safeMsg, "error");
        button.disabled = false;
    }
};

checkExistingSession();
