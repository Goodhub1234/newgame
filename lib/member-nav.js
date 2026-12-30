import { supabase } from "./supabase.js";
import { currentUser, logout } from "./auth.js";

const $ = id => document.getElementById(id);
let revision = 0;
let activeUser = null;

function updateMenuUI(user, profile, errorMessage = "") {
    activeUser = user;
    const statusEl = $("member-status");
    const noticeEl = $("member-gate-notice");
    const signupLink = $("signup-link");
    const loginLink = $("login-link");
    const profileLink = $("profile-link");
    const logoutBtn = $("logout-button");

    if (statusEl) {
        statusEl.textContent = errorMessage
            ? errorMessage
            : user
                ? (profile?.display_name ? `${profile.display_name}님` : "프로필 완료 필요")
                : "비회원";
    }
    if (signupLink) signupLink.hidden = !!user;
    if (loginLink) loginLink.hidden = !!user;
    if (profileLink) profileLink.hidden = !user;
    if (logoutBtn) logoutBtn.hidden = !user;
    if (noticeEl) noticeEl.hidden = !!user;
}

async function render() {
    const version = ++revision;
    try {
        const user = await currentUser();
        if (version !== revision) return;
        let profile = null;
        if (user) {
            const { data } = await supabase
                .from("edu_member_profiles")
                .select("display_name")
                .eq("id", user.id)
                .maybeSingle();
            profile = data;
        }
        if (version !== revision) return;
        updateMenuUI(user, profile);
    } catch {
        if (version !== revision) return;
        updateMenuUI(null, null, "비회원");
    }
}

document.addEventListener("click", e => {
    const protectedEl = e.target.closest?.("[data-requires-auth]");
    if (!protectedEl || activeUser) return;
    e.preventDefault();
    const statusEl = $("member-status");
    const noticeEl = $("member-gate-notice");
    if (statusEl) statusEl.textContent = "로그인이 필요한 메뉴입니다.";
    if (noticeEl) noticeEl.hidden = false;
});

const logoutBtn = $("logout-button");
if (logoutBtn) {
    logoutBtn.onclick = async () => {
        logoutBtn.disabled = true;
        try {
            await logout();
            await render();
        } catch {
            const statusEl = $("member-status");
            if (statusEl) statusEl.textContent = "로그아웃을 다시 시도하세요.";
        } finally {
            logoutBtn.disabled = false;
        }
    };
}

supabase.auth.onAuthStateChange(() => {
    setTimeout(render, 0);
});

render();
