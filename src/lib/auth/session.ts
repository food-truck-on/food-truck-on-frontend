import type { SocialLoginResult, SocialProvider } from "@/lib/api/types";

/**
 * 로그인 상태. 로그인 결과(토큰 · 계정)를 브라우저(localStorage)에 둔다.
 *
 * **토큰을 어디에 둘지는 아직 정하지 않았다.** localStorage는 페이지 스크립트가 읽을 수 있어서
 * 실제 토큰을 두기에는 약하다. 백엔드가 httpOnly 쿠키로 내려줄 수 있는지 확인이 필요하다(status.md).
 * 화면은 이 파일의 함수만 쓰므로 저장 방식이 바뀌어도 여기만 고친다.
 *
 * 저장소가 막힌 환경(사생활 보호 모드 등)에서도 화면이 죽지 않게 모든 접근을 try로 감싼다.
 */

const KEY = "food-truck-on:session";
/** 같은 탭 안에서 로그인·로그아웃을 알리는 신호. storage 이벤트는 다른 탭에서만 온다 */
const CHANGE_EVENT = "food-truck-on:session-change";

/**
 * provider는 로그인 응답(명세 1-1)에 없다. 사장님이 누른 버튼으로 프론트가 이미 알고 있어서 함께 둔다.
 * "어느 계정으로 들어와 있는지"를 보이는 데만 쓴다(로그인 토스트, 로그아웃 확인창).
 */
type Session = Pick<SocialLoginResult, "access_token" | "refresh_token" | "user"> & {
  provider: SocialProvider;
};

/** 화면에 보일 로그인 계정. 토큰은 내보내지 않는다 */
export type SignedInAccount = {
  /** "김달인님". 닉네임이 비어 오면 "사장님" */
  displayName: string;
  /** 이 기능 전에 저장된 세션에는 없다 */
  provider: SocialProvider | null;
};

export function saveSession(result: SocialLoginResult, provider: SocialProvider): void {
  const session: Session = {
    access_token: result.access_token,
    refresh_token: result.refresh_token,
    user: result.user,
    provider,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // 저장이 막혀 있으면 이번 방문 동안만 로그인 없이 진행된다. 다음 화면에서 다시 로그인을 요청한다
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 지울 수 없으면 이미 없는 것과 같다
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function readSession(): Partial<Session> | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw === null ? null : (JSON.parse(raw) as Partial<Session> | null);
  } catch {
    return null;
  }
}

/** API 요청에 실을 access_token. 로그인하지 않았으면 null (lib/api/client.ts) */
export function getAccessToken(): string | null {
  const token = readSession()?.access_token;
  return typeof token === "string" && token !== "" ? token : null;
}

/** 토큰 재발급(AUTH-2)에 보낼 refresh_token */
export function getRefreshToken(): string | null {
  const token = readSession()?.refresh_token;
  return typeof token === "string" && token !== "" ? token : null;
}

/**
 * 재발급받은 토큰으로 바꿔 넣는다. 계정 정보(user · provider)는 그대로 둔다.
 * 로그인 상태는 바뀌지 않으므로 화면에 알리지 않는다(CHANGE_EVENT를 보내지 않는다).
 */
export function updateTokens(accessToken: string, refreshToken: string): void {
  const session = readSession();
  if (!session) return;
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...session, access_token: accessToken, refresh_token: refreshToken }),
    );
  } catch {
    // 저장이 막혀 있으면 다음 요청이 다시 401을 받아 로그인으로 보낸다
  }
}

/** 같은 글자면 다시 풀어 보지 않는다. useSyncExternalStore가 그릴 때마다 부른다 */
let checkedRaw: string | null = null;
let checkedValid = false;

/**
 * 로그인돼 있는가. **저장된 값에 토큰이 들어 있어야** 로그인으로 본다(2026-12-01).
 *
 * 전에는 키가 있기만 하면 로그인으로 봤다. 값이 깨졌거나(저장 도중 끊김) 누가 아무 글자나 넣어 둬도
 * 사장님 화면이 열렸다. 그런 값은 로그인하지 않은 것으로 본다 — 사장님 화면이 로그인으로 보낸다.
 *
 * 이건 **화면을 보여 줄지**만 정한다. 토큰이 진짜인지는 서버만 안다. 서버가 401을 주면
 * 그때 세션을 지우고 로그인으로 보낸다(features/auth/SessionExpiryWatcher.tsx).
 */
export function hasSession(): boolean {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return false;
  }
  if (raw === checkedRaw) return checkedValid;
  checkedRaw = raw;
  checkedValid = raw !== null && hasToken(raw);
  return checkedValid;
}

function hasToken(raw: string): boolean {
  try {
    const session = JSON.parse(raw) as Partial<Session> | null;
    return typeof session?.access_token === "string" && session.access_token !== "";
  } catch {
    return false;
  }
}

/** 같은 세션이면 같은 객체를 돌려준다. useSyncExternalStore는 값이 바뀌면 매번 다시 그린다 */
let cachedRaw: string | null = null;
let cachedAccount: SignedInAccount | null = null;

/**
 * 지금 로그인한 계정. 로그인하지 않았거나 읽을 수 없으면 null.
 * `subscribeSession`과 함께 useSyncExternalStore에 넘겨도 된다.
 *
 * 카카오 닉네임은 사장님이 동의하지 않으면 비어 올 수 있다. 그때는 "사장님"으로 부른다.
 */
export function getSignedInAccount(): SignedInAccount | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return null;
  }
  if (raw === cachedRaw) return cachedAccount;
  cachedRaw = raw;
  cachedAccount = raw === null ? null : parseAccount(raw);
  return cachedAccount;
}

function parseAccount(raw: string): SignedInAccount | null {
  try {
    const session = JSON.parse(raw) as Partial<Session>;
    const nickname = session.user?.nickname?.trim();
    return {
      displayName: nickname ? `${nickname}님` : "사장님",
      provider:
        session.provider === "kakao" || session.provider === "google"
          ? session.provider
          : null,
    };
  } catch {
    return null;
  }
}

/** useSyncExternalStore용. 로그인 상태가 바뀌면 다시 그리게 한다 */
export function subscribeSession(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
