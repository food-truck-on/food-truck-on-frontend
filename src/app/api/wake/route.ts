/**
 * POST /api/wake — 잠든 백엔드를 미리 깨운다(2026-12-10).
 *
 * 백엔드 서버는 한동안 요청이 없으면 잠들고, 깨어나는 데 27~82초가 걸린다(12/10 첫 요청 27.5초).
 * 카카오톡은 사장님이 "카카오톡으로 공유하기"를 누르는 순간 /t/:slug의 미리보기를 읽어 가는데,
 * 그때 백엔드가 자고 있으면 미리보기가 3초(이미지)·10초(제목)에 끊겨 트럭 이름 없는 카드가 나간다.
 * 카카오는 그 카드를 한동안 저장해 두므로 손님들에게 계속 그렇게 보인다.
 *
 * 그래서 사장님이 앱을 여는 순간(app/owner/layout.tsx) 여기를 불러 백엔드를 깨워 둔다.
 * 오픈하고 공유를 누르기까지 몇 분은 걸리므로 그동안 깨어난다.
 *
 * 브라우저가 백엔드를 직접 부르지 않는 까닭 — 브라우저 호출 차단(CORS)이 아직 풀리지 않았다(frontend.md).
 * 응답을 기다리지 않는다. 요청이 백엔드에 닿기만 하면 깨어나기 시작한다.
 */
const API_BASE_URL = (process.env.API_BASE_URL ?? "").replace(/\/+$/, "");

/** 깨우기 요청을 붙들고 있는 최대 시간. 닿기만 하면 되므로 짧게 끊는다 */
const WAKE_TIMEOUT_MS = 2_000;

export async function POST() {
  if (API_BASE_URL) {
    await fetch(`${API_BASE_URL}/api/v1/health`, {
      signal: AbortSignal.timeout(WAKE_TIMEOUT_MS),
      cache: "no-store",
    }).catch(() => {
      // 시간 초과는 정상이다 — 깨어나는 중이라는 뜻이다
    });
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
