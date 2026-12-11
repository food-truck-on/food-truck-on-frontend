import { clearSession, getAccessToken, getRefreshToken, updateTokens } from "@/lib/auth/session";
import { ApiError } from "./error";

/**
 * 브라우저가 백엔드를 직접 부르는 통로. 사장님 화면 · 로그인 · 주변 트럭이 쓴다(2026-12-11).
 *
 * **주소는 `NEXT_PUBLIC_API_BASE_URL`로 받는다.** 비어 있으면 `realApi`가 false고, 화면은 전처럼 목데이터를 쓴다
 * (lib/api/*.ts가 함수마다 갈라 준다). 환경 변수를 넣기 전의 배포본도 그대로 동작한다.
 *
 * 서버 전용 `API_BASE_URL`(lib/api/customer.ts)과 따로 둔 까닭:
 * - 브라우저 번들에 들어가는 값은 `NEXT_PUBLIC_`이 붙어야 하고, **빌드할 때** 박힌다.
 *   Cloudflare에서는 빌드 변수(Settings → Build → Variables)로 넣는다. 런타임 변수(wrangler.jsonc vars)로는 안 된다
 * - 프록시(우리 서버를 거쳐 부르기)로 하지 않는다. 손님 API는 IP마다 1분 60회로 막는데(명세 CUSTOMER-*),
 *   프록시를 거치면 모든 손님이 한 IP로 보여 함께 막힌다. 백엔드가 이 사이트 출처의 CORS를 열어 두었다
 */
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");

/** 실제 백엔드를 부르는가. false면 목데이터 */
export const realApi = API_BASE_URL !== "";

/** 응답을 기다리는 최대 시간. 넘으면 NETWORK_ERROR로 본다 */
const TIMEOUT_MS = 15_000;

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** JSON으로 보낼 본문 */
  body?: unknown;
  /** 로그인 토큰을 싣는가. 기본 true — 로그인 없이 부르는 API(소셜 로그인 · 손님 API)만 false */
  auth?: boolean;
  /** 주소 끝에 붙일 값 */
  query?: Record<string, string | number | undefined>;
};

/**
 * 백엔드를 부르고 JSON 본문을 돌려준다. 본문이 없는 응답(204)은 undefined.
 *
 * - 실패하면 명세 "공통 에러 응답"의 `{ error: { code, message } }`를 `ApiError`로 던진다
 * - 서버가 아예 답하지 않으면(시간 초과 · 연결 실패) `NETWORK_ERROR`
 * - **로그인 토큰이 만료돼 401이 오면 토큰을 한 번 새로 받고 다시 부른다.** access_token은 1시간이면 만료된다(명세 인증 공통).
 *   새로 받기도 실패하면 세션을 지우고 `UNAUTHORIZED`를 던진다 — 사장님 화면이 로그인으로 보낸다(SessionExpiryWatcher)
 */
export async function apiFetch<T>(path: string, options: Options = {}): Promise<T> {
  const { auth = true } = options;
  const response = await send(path, options, auth ? getAccessToken() : null);

  if (response.status === 401 && auth) {
    const refreshed = await refreshTokens();
    if (refreshed === "unreachable") {
      // 서버가 답하지 않았다. 로그인이 풀린 게 아니므로 세션은 둔다
      throw new ApiError("NETWORK_ERROR", "서버에 연결하지 못했어요");
    }
    if (refreshed === "invalid") {
      clearSession();
      throw new ApiError("UNAUTHORIZED", "로그인이 필요해요");
    }
    return parse<T>(await send(path, options, getAccessToken()));
  }
  return parse<T>(response);
}

async function send(path: string, options: Options, token: string | null): Promise<Response> {
  const url = new URL(`${API_BASE_URL}/api/v1${path}`);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    return await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError("NETWORK_ERROR", "서버에 연결하지 못했어요");
  }
}

async function parse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw toApiError(response.status, body);
  return body as T;
}

function toApiError(status: number, body: unknown): ApiError {
  const error = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error;
  const fallback = status === 401 ? "UNAUTHORIZED" : status >= 500 ? "INTERNAL_SERVER_ERROR" : "BAD_REQUEST";
  return new ApiError(
    typeof error?.code === "string" ? error.code : fallback,
    typeof error?.message === "string" ? error.message : "서버에 문제가 있어요",
  );
}

/**
 * 한 번에 하나만 새로 받는다. 화면이 요청 여러 개를 동시에 보내 모두 401을 받아도 재발급은 한 번이다.
 * 백엔드는 재발급할 때마다 refresh_token을 바꾸고 앞의 것을 무효로 만든다(명세 AUTH-2) —
 * 두 번 보내면 두 번째가 이미 무효가 된 토큰으로 가서 로그아웃된다.
 */
type RefreshResult = "ok" | "invalid" | "unreachable";

let refreshing: Promise<RefreshResult> | null = null;

function refreshTokens(): Promise<RefreshResult> {
  refreshing ??= doRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** AUTH-2. POST /api/v1/auth/refresh */
async function doRefresh(): Promise<RefreshResult> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return "invalid";

  let response: Response;
  try {
    response = await send("/auth/refresh", { method: "POST", body: { refresh_token: refreshToken } }, null);
  } catch {
    return "unreachable";
  }
  // 401(만료 · 다른 기기 로그인으로 무효) · 400만 로그인이 풀린 것으로 본다. 5xx는 서버 문제라 세션을 지우지 않는다
  if (response.status >= 500) return "unreachable";
  if (!response.ok) return "invalid";

  const tokens = (await response.json().catch(() => null)) as
    | { access_token?: unknown; refresh_token?: unknown }
    | null;
  if (typeof tokens?.access_token !== "string" || typeof tokens.refresh_token !== "string") {
    return "unreachable";
  }
  updateTokens(tokens.access_token, tokens.refresh_token);
  return "ok";
}
