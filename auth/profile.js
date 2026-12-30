import { supabase } from "../lib/supabase.js";
import { currentUser, saveProfile } from "../lib/auth.js";

const $ = id => document.getElementById(id);

function setStatus(message, type = "") {
    const el = $("status");
    el.textContent = message;
    el.className = type ? `is-${type}` : "";
}

supabase.auth.onAuthStateChange(event => {
    if (event === "SIGNED_OUT") {
        location.replace("login.html");
    }
});

async function init() {
    const user = await currentUser();
    if (!user) {
        location.replace("login.html");
        return;
    }
    const { data: p, error } = await supabase
        .from("edu_member_profiles")
        .select("login_id,display_name,birth_date")
        .eq("id", user.id)
        .maybeSingle();
    if (error) {
        setStatus("프로필을 조회하지 못했습니다.", "error");
        return;
    }
    const id = user.email?.split("@")[0] ?? "";
    $("id").value = p?.login_id ?? id;
    $("name").value = p?.display_name ?? "";
    $("birth").value = p?.birth_date ?? "";
    $("birth").readOnly = !!p;
    $("birth").setAttribute("aria-readonly", p ? "true" : "false");
    $("profile").hidden = false;
    setStatus(p ? "내 프로필" : "가입 정보를 완료하세요.");

    $("profile").onsubmit = async e => {
        e.preventDefault();
        const button = e.target.querySelector("button");
        button.disabled = true;
        setStatus("저장 중...");
        try {
            const name = $("name").value.trim();
            if (!name || name.length > 20)
                throw new Error("이름은 1~20자로 입력하세요.");
            if (!p) {
                if (!id) throw new Error("계정 ID를 확인할 수 없습니다.");
                await saveProfile(user, id, name, $("birth").value);
                location.reload();
            } else {
                const { error: updateError } = await supabase
                    .from("edu_member_profiles")
                    .update({ display_name: name })
                    .eq("id", user.id);
                if (updateError) throw updateError;
                setStatus("저장 완료", "ok");
            }
        } catch (err) {
            setStatus(err?.message || "저장 실패. 다시 확인하세요.", "error");
        } finally {
            button.disabled = false;
        }
    };
}

init();