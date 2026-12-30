import { supabase } from "../lib/supabase.js";
import { normalizeId, signUp, saveProfile } from "../lib/auth.js";

const $ = id => document.getElementById(id);

function setStatus(message, type = "") {
    const el = $("status");
    el.textContent = message;
    el.className = type ? `is-${type}` : "";
}

$("signup").onsubmit = async e => {
    e.preventDefault();
    const button = e.target.querySelector("button");
    button.disabled = true;
    setStatus("가입 처리 중...");
    let created = false;
    try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error || session) {
            setStatus(
                session
                    ? "기존 계정에서 먼저 로그아웃한 뒤 회원가입하세요."
                    : "인증 상태를 확인할 수 없습니다.",
                "error"
            );
            return;
        }
        const id = normalizeId($("id").value);
        const name = $("name").value.trim();
        const birth = $("birth").value;
        const password = $("password").value;
        if (!name || name.length > 20 || !birth || password.length < 12 || password.length > 72 || !password.trim())
            throw new Error("네 항목과 비밀번호 길이(12~72자)를 확인하세요.");

        const user = await signUp(id, password);
        created = true;
        $("password").value = "";
        $("signup").hidden = true;
        $("receipt").hidden = false;

        await saveProfile(user, id, name, birth);
        const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
        $("go-login").hidden = false;
        $("go-profile").hidden = !signOutError;
        $("receipt-guide").textContent = signOutError
            ? "가입은 완료되었으나 자동 로그아웃에 실패했습니다. 마이페이지에서 로그아웃한 뒤 다시 로그인하세요."
            : "회원가입이 완료되었습니다. 아래 링크에서 ID와 비밀번호로 로그인하세요.";
        setStatus("가입 완료!", "ok");
    } catch (err) {
        if (created) {
            $("go-login").hidden = true;
            $("go-profile").hidden = false;
            $("receipt-guide").textContent =
                "계정은 생성되었지만 프로필 저장에 실패했습니다. 현재 로그인 상태로 마이페이지에서 이름과 생년월일을 다시 저장하세요.";
            setStatus("프로필 저장 실패 — 아래 복구 안내를 따라 완료하세요.", "error");
        } else {
            setStatus(
                err?.message || "가입 실패: ID·비밀번호·네트워크·인증 설정을 확인하세요.",
                "error"
            );
        }
    } finally {
        $("password").value = "";
        if (!created) button.disabled = false;
    }
};
