import { supabase } from "./supabase.js";

export function normalizeId(id) {
    const v = id.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(v))
        throw new Error("ID는 영문·숫자·밑줄 3~20자");
    return v;
}
export const accountEmail = id =>
    normalizeId(id) + "@arcade.example.com";

export async function signUp(id, password) {
    if (typeof password !== "string" || password.length < 12 || password.length > 72 || !password.trim())
        throw new Error("비밀번호는 공백 외 문자를 포함해 12~72자로 입력하세요.");
    const { data, error } = await supabase.auth.signUp({
        email: accountEmail(id), password
    });
    if (error) {
        const msg = (error.message || "").toLowerCase();
        const code = (error.code || "").toLowerCase();
        if (code === "user_already_exists" || msg.includes("already registered") || msg.includes("already exists"))
            throw new Error("이미 사용 중인 ID입니다.");
        if (code === "email_address_invalid" || msg.includes("is invalid"))
            throw new Error("인증 설정(Confirm email 비활성화) 또는 가상 이메일 도메인을 확인하세요.");
        if (error.status === 429 || code === "over_request_rate_limit" || msg.includes("rate limit"))
            throw new Error("요청이 너무 많습니다. 잠시 후 다시 시도하세요.");
        throw new Error("회원가입 처리 중 오류가 발생했습니다. 인증 설정과 네트워크를 확인하세요.");
    }
    if (!data.session || !data.user)
        throw new Error("실습 프로젝트 인증 설정(이메일 인증 비활성화)을 확인하세요.");
    return data.user;
}
export async function saveProfile(user, id, name, birth) {
    const cleanName = name.trim();
    if (!cleanName || cleanName.length > 20)
        throw new Error("이름은 1~20자로 입력하세요.");
    const { error } = await supabase
        .from("edu_member_profiles").insert({
            id: user.id, login_id: normalizeId(id),
            display_name: cleanName, birth_date: birth
        });
    if (error) {
        if (error.code === "23505")
            throw new Error("이미 사용 중인 ID입니다.");
        throw new Error("프로필 저장에 실패했습니다.");
    }
}
